import json
import secrets

from django.conf import settings
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .services.auth_service import require_user, require_roles
from .services.flow_service import flow_request_post, flow_request_get


@api_view(['POST'])
def create_payment_session(request):
    usuario, error = require_user(request)

    if error:
        return error

    permiso = require_roles(usuario, ['ADMINISTRADOR'])

    if permiso:
        return permiso

    api_key = getattr(settings, 'FLOW_API_KEY', '')
    secret_key = getattr(settings, 'FLOW_SECRET_KEY', '')
    site_url = getattr(settings, 'SITE_URL', 'https://seguridad.losinvencibles.online').rstrip('/')
    currency = getattr(settings, 'FLOW_CURRENCY', 'PEN')

    if not api_key or not secret_key:
        return Response(
            {'detail': 'Faltan FLOW_API_KEY o FLOW_SECRET_KEY en .env.'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    try:
        amount = int(request.data.get('amount', 1))
    except Exception:
        amount = 1

    concepto = request.data.get('concepto', 'Mantenimiento de página')

    payer_email = (
        request.data.get('payer_email')
        or request.data.get('email')
        or getattr(settings, 'FLOW_PAYER_EMAIL', '')
        or usuario.correo
    )
    payer_email = str(payer_email).strip()

    if '@' not in payer_email or '.' not in payer_email:
        return Response(
            {'detail': 'Debes ingresar un correo real para realizar el pago con Flow.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    commerce_order = f'SEG-{usuario.id_usuario}-{int(timezone.now().timestamp())}-{secrets.token_hex(4)}'

    params = {
        'apiKey': api_key,
        'commerceOrder': commerce_order,
        'subject': concepto,
        'currency': currency,
        'amount': amount,
        'email': payer_email,
        'paymentMethod': 9,
        'urlConfirmation': f'{site_url}/api/payments/confirm/',
        'urlReturn': f'{site_url}/',
        'optional': json.dumps({
            'usuario_id': usuario.id_usuario,
            'usuario': usuario.nombre,
            'concepto': concepto,
            'proyecto': 'Seguridad Arequipa',
        }),
    }

    result = flow_request_post('/payment/create', params)

    if result.get('error'):
        print('FLOW_CREATE_ERROR:', result, flush=True)

        return Response(
            {
                'provider': 'Flow',
                'status': 'error',
                'detail': 'Flow rechazó la creación del pago: ' + json.dumps(result, ensure_ascii=False),
                'flow_response': result,
            },
            status=status.HTTP_502_BAD_GATEWAY
        )

    checkout_url = f"{result.get('url')}?token={result.get('token')}"

    return Response({
        'provider': 'Flow',
        'status': 'created',
        'commerce_order': commerce_order,
        'flow_order': result.get('flowOrder'),
        'token': result.get('token'),
        'checkout_url': checkout_url,
        'amount': amount,
        'currency': currency,
        'concepto': concepto,
    })


@api_view(['POST', 'GET'])
def confirm_payment(request):
    token = request.data.get('token') or request.query_params.get('token')

    if not token:
        return Response({'detail': 'Flow no envió token.'}, status=status.HTTP_400_BAD_REQUEST)

    api_key = getattr(settings, 'FLOW_API_KEY', '')

    result = flow_request_get('/payment/getStatus', {
        'apiKey': api_key,
        'token': token,
    })

    if result.get('error'):
        return Response(
            {
                'provider': 'Flow',
                'status': 'error',
                'detail': 'No se pudo consultar el estado del pago.',
                'flow_response': result,
            },
            status=status.HTTP_502_BAD_GATEWAY
        )

    estado_flow = result.get('status')
    estado_texto = {
        1: 'pendiente',
        2: 'pagada',
        3: 'rechazada',
        4: 'anulada',
    }.get(estado_flow, 'desconocido')

    return Response({
        'provider': 'Flow',
        'status': estado_texto,
        'flow_status': estado_flow,
        'flow_response': result,
        'checked_at': timezone.now(),
    })
