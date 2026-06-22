import hashlib
import hmac
import json
import secrets
import urllib.parse
import urllib.request
from decimal import Decimal, InvalidOperation
from urllib.error import HTTPError, URLError

from django.conf import settings
from django.core import signing
from django.db.models import Count
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import EUsuario, EIncidencia, EReporte
from .serializers import EUsuarioSerializer, EIncidenciaSerializer, EReporteSerializer


TOKEN_SALT = 'proyecto-seguridad-arequipa-token'


def hash_password(password: str) -> str:
    return 'sha256$' + hashlib.sha256(password.encode('utf-8')).hexdigest()


def create_token(usuario: EUsuario) -> str:
    return signing.dumps(
        {'id_usuario': usuario.id_usuario, 'rol': usuario.rol},
        salt=TOKEN_SALT
    )


def get_auth_user(request):
    header = request.headers.get('Authorization', '')
    if header.startswith('Bearer '):
        token = header.replace('Bearer ', '').strip()
        try:
            data = signing.loads(token, salt=TOKEN_SALT, max_age=60 * 60 * 24)
            return EUsuario.objects.get(id_usuario=data['id_usuario'], activo=True)
        except Exception:
            return None

    # Permite pruebas rápidas por curl: -H "X-User-Id: 1"
    user_id = request.headers.get('X-User-Id')
    if user_id:
        try:
            return EUsuario.objects.get(id_usuario=user_id, activo=True)
        except Exception:
            return None

    return None


def require_user(request):
    usuario = get_auth_user(request)
    if not usuario:
        return None, Response(
            {'detail': 'No autenticado o sesión vencida.'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    return usuario, None


def require_roles(usuario, roles):
    if usuario.rol not in roles:
        return Response(
            {'detail': 'No tiene permisos para esta acción.'},
            status=status.HTTP_403_FORBIDDEN
        )
    return None


def parse_decimal(value):
    if value in (None, ''):
        return None
    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None


def call_external_geocoder(address: str):
    if not address:
        return None

    try:
        google_key = getattr(settings, 'GOOGLE_MAPS_API_KEY', '')

        if google_key:
            query = urllib.parse.urlencode({'address': address, 'key': google_key})
            url = f'https://maps.googleapis.com/maps/api/geocode/json?{query}'
            req = urllib.request.Request(url, headers={'User-Agent': 'SeguridadArequipa/1.0'})
            with urllib.request.urlopen(req, timeout=8) as response:
                payload = json.loads(response.read().decode('utf-8'))

            if payload.get('status') == 'OK' and payload.get('results'):
                first = payload['results'][0]
                loc = first['geometry']['location']
                return {
                    'provider': 'Google Geocoding API',
                    'display_name': first.get('formatted_address', address),
                    'lat': loc.get('lat'),
                    'lon': loc.get('lng'),
                }

        query = urllib.parse.urlencode({
            'q': address + ', Arequipa, Peru',
            'format': 'json',
            'limit': 1,
        })
        url = f'https://nominatim.openstreetmap.org/search?{query}'
        req = urllib.request.Request(url, headers={'User-Agent': 'SeguridadArequipaAcademico/1.0'})

        with urllib.request.urlopen(req, timeout=8) as response:
            payload = json.loads(response.read().decode('utf-8'))

        if payload:
            first = payload[0]
            return {
                'provider': 'OpenStreetMap Nominatim',
                'display_name': first.get('display_name', address),
                'lat': first.get('lat'),
                'lon': first.get('lon'),
            }

    except Exception as exc:
        return {
            'provider': 'Sin conexión externa',
            'error': str(exc),
            'lat': None,
            'lon': None,
            'display_name': address,
        }

    return {
        'provider': 'OpenStreetMap Nominatim',
        'error': 'Ubicación no encontrada',
        'lat': None,
        'lon': None,
        'display_name': address,
    }


@api_view(['GET'])
def health_check(request):
    return Response({'status': 'ok', 'service': 'API Seguridad Ciudadana Arequipa'})


@api_view(['POST'])
def register_user(request):
    nombre = request.data.get('nombre', '').strip()
    correo = request.data.get('correo', '').strip().lower()
    password = request.data.get('password', request.data.get('contrasena', ''))
    rol = request.data.get('rol', 'CIUDADANO').upper()

    if rol not in ['ADMINISTRADOR', 'POLICIA', 'CIUDADANO']:
        return Response({'detail': 'Rol inválido.'}, status=status.HTTP_400_BAD_REQUEST)

    if not nombre or not correo or not password:
        return Response({'detail': 'Nombre, correo y contraseña son obligatorios.'}, status=status.HTTP_400_BAD_REQUEST)

    if EUsuario.objects.filter(correo=correo).exists():
        return Response({'detail': 'Ya existe un usuario con ese correo.'}, status=status.HTTP_400_BAD_REQUEST)

    usuario = EUsuario.objects.create(
        nombre=nombre,
        correo=correo,
        contrasena=hash_password(password),
        rol=rol
    )

    return Response({
        'usuario': EUsuarioSerializer(usuario).data,
        'token': create_token(usuario)
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
def login_user(request):
    correo = request.data.get('correo', '').strip().lower()
    password = request.data.get('password', request.data.get('contrasena', ''))

    try:
        usuario = EUsuario.objects.get(correo=correo, activo=True)
    except EUsuario.DoesNotExist:
        return Response({'detail': 'Credenciales incorrectas.'}, status=status.HTTP_401_UNAUTHORIZED)

    if usuario.contrasena != hash_password(password):
        return Response({'detail': 'Credenciales incorrectas.'}, status=status.HTTP_401_UNAUTHORIZED)

    return Response({
        'usuario': EUsuarioSerializer(usuario).data,
        'token': create_token(usuario)
    })


@api_view(['GET'])
def me(request):
    usuario, error = require_user(request)
    if error:
        return error

    return Response({'usuario': EUsuarioSerializer(usuario).data})


@api_view(['GET'])
def dashboard(request):
    usuario, error = require_user(request)
    if error:
        return error

    incidencias_base = EIncidencia.objects.select_related('usuario', 'policia_asignado').all()

    if usuario.rol == 'CIUDADANO':
        incidencias_base = incidencias_base.filter(usuario=usuario)
    elif usuario.rol == 'POLICIA':
        incidencias_base = (
            incidencias_base.filter(policia_asignado=usuario)
            | EIncidencia.objects.select_related('usuario', 'policia_asignado').filter(policia_asignado__isnull=True)
        )

    por_estado = dict(
        incidencias_base.values_list('estado').annotate(total=Count('estado'))
    )

    recientes = EIncidenciaSerializer(incidencias_base.distinct().order_by('-fecha')[:5], many=True).data

    return Response({
        'usuario': EUsuarioSerializer(usuario).data,
        'totales': {
            'usuarios': EUsuario.objects.count() if usuario.rol == 'ADMINISTRADOR' else None,
            'incidencias': incidencias_base.distinct().count(),
            'reportes': EReporte.objects.count() if usuario.rol == 'ADMINISTRADOR' else EReporte.objects.filter(usuario=usuario).count(),
        },
        'por_estado': por_estado,
        'recientes': recientes,
    })


@api_view(['GET'])
def users_list(request):
    usuario, error = require_user(request)
    if error:
        return error

    permiso = require_roles(usuario, ['ADMINISTRADOR'])
    if permiso:
        return permiso

    return Response(EUsuarioSerializer(EUsuario.objects.all(), many=True).data)


@api_view(['GET', 'POST'])
def incidencias_list_create(request):
    usuario, error = require_user(request)
    if error:
        return error

    if request.method == 'GET':
        queryset = EIncidencia.objects.select_related('usuario', 'policia_asignado').all()

        if usuario.rol == 'CIUDADANO':
            queryset = queryset.filter(usuario=usuario)
        elif usuario.rol == 'POLICIA':
            queryset = (
                queryset.filter(policia_asignado=usuario)
                | EIncidencia.objects.select_related('usuario', 'policia_asignado').filter(policia_asignado__isnull=True)
            )

        return Response(EIncidenciaSerializer(queryset.distinct(), many=True).data)

    descripcion = request.data.get('descripcion', '').strip()
    ubicacion = request.data.get('ubicacion', '').strip()

    if not descripcion or not ubicacion:
        return Response({'detail': 'La incidencia debe tener descripción y ubicación.'}, status=status.HTTP_400_BAD_REQUEST)

    latitud = parse_decimal(request.data.get('latitud'))
    longitud = parse_decimal(request.data.get('longitud'))
    geocoding = None

    if latitud is None or longitud is None:
        geocoding = call_external_geocoder(ubicacion)
        if geocoding and geocoding.get('lat') and geocoding.get('lon'):
            latitud = parse_decimal(geocoding.get('lat'))
            longitud = parse_decimal(geocoding.get('lon'))
            ubicacion = geocoding.get('display_name') or ubicacion

    policia_id = request.data.get('policia_asignado')
    policia = None

    if policia_id:
        policia = EUsuario.objects.filter(id_usuario=policia_id, rol='POLICIA').first()

    incidencia = EIncidencia.objects.create(
        descripcion=descripcion,
        ubicacion=ubicacion,
        latitud=latitud,
        longitud=longitud,
        usuario=usuario,
        policia_asignado=policia,
    )

    return Response({
        'incidencia': EIncidenciaSerializer(incidencia).data,
        'api_externa': geocoding,
    }, status=status.HTTP_201_CREATED)


@api_view(['GET', 'PATCH'])
def incidencia_detail_update(request, pk):
    usuario, error = require_user(request)
    if error:
        return error

    try:
        incidencia = EIncidencia.objects.select_related('usuario', 'policia_asignado').get(pk=pk)
    except EIncidencia.DoesNotExist:
        return Response({'detail': 'Incidencia no encontrada.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        if usuario.rol == 'CIUDADANO' and incidencia.usuario_id != usuario.id_usuario:
            return Response({'detail': 'No puede ver esta incidencia.'}, status=status.HTTP_403_FORBIDDEN)
        return Response(EIncidenciaSerializer(incidencia).data)

    if usuario.rol not in ['ADMINISTRADOR', 'POLICIA']:
        return Response({'detail': 'Solo policía o administrador pueden actualizar el estado.'}, status=status.HTTP_403_FORBIDDEN)

    estado = request.data.get('estado')
    if estado:
        if estado not in dict(EIncidencia.ESTADOS):
            return Response({'detail': 'Estado inválido.'}, status=status.HTTP_400_BAD_REQUEST)
        incidencia.estado = estado

    if usuario.rol == 'ADMINISTRADOR' and request.data.get('policia_asignado'):
        policia = EUsuario.objects.filter(
            id_usuario=request.data.get('policia_asignado'),
            rol='POLICIA'
        ).first()
        incidencia.policia_asignado = policia

    incidencia.save()
    return Response(EIncidenciaSerializer(incidencia).data)


def generar_detalle_reporte():
    total = EIncidencia.objects.count()
    pendientes = EIncidencia.objects.filter(estado='PENDIENTE').count()
    en_atencion = EIncidencia.objects.filter(estado='EN_ATENCION').count()
    atendidas = EIncidencia.objects.filter(estado='ATENDIDA').count()
    descartadas = EIncidencia.objects.filter(estado='DESCARTADA').count()

    total_usuarios = EUsuario.objects.count()
    total_admins = EUsuario.objects.filter(rol='ADMINISTRADOR').count()
    total_policias = EUsuario.objects.filter(rol='POLICIA').count()
    total_ciudadanos = EUsuario.objects.filter(rol='CIUDADANO').count()

    asignadas = EIncidencia.objects.filter(policia_asignado__isnull=False).count()
    sin_asignar = EIncidencia.objects.filter(policia_asignado__isnull=True).count()

    fecha_actual = timezone.localtime(timezone.now()).strftime('%d/%m/%Y %H:%M:%S')

    lineas = []
    lineas.append('REPORTE DETALLADO DE SEGURIDAD CIUDADANA AREQUIPA')
    lineas.append('=' * 60)
    lineas.append(f'Fecha de generación: {fecha_actual}')
    lineas.append('')
    lineas.append('1. RESUMEN GENERAL')
    lineas.append(f'- Total de incidencias registradas: {total}')
    lineas.append(f'- Incidencias pendientes: {pendientes}')
    lineas.append(f'- Incidencias en atención: {en_atencion}')
    lineas.append(f'- Incidencias atendidas: {atendidas}')
    lineas.append(f'- Incidencias descartadas: {descartadas}')
    lineas.append('')
    lineas.append('2. ASIGNACIÓN POLICIAL')
    lineas.append(f'- Incidencias asignadas a policías: {asignadas}')
    lineas.append(f'- Incidencias sin policía asignado: {sin_asignar}')
    lineas.append('')
    lineas.append('3. USUARIOS DEL SISTEMA')
    lineas.append(f'- Total de usuarios registrados: {total_usuarios}')
    lineas.append(f'- Administradores: {total_admins}')
    lineas.append(f'- Policías: {total_policias}')
    lineas.append(f'- Ciudadanos: {total_ciudadanos}')
    lineas.append('')
    lineas.append('4. INCIDENCIAS POR USUARIO REPORTANTE')

    usuarios = (
        EUsuario.objects
        .annotate(total_incidencias=Count('incidencias'))
        .filter(total_incidencias__gt=0)
        .order_by('-total_incidencias', 'nombre')
    )

    if usuarios.exists():
        for item in usuarios:
            lineas.append(f'- {item.nombre} ({item.rol}): {item.total_incidencias} incidencia(s)')
    else:
        lineas.append('- No hay incidencias registradas por usuarios.')

    lineas.append('')
    lineas.append('5. INCIDENCIAS POR POLICÍA ASIGNADO')

    policias = (
        EUsuario.objects
        .filter(rol='POLICIA')
        .annotate(total_asignadas=Count('incidencias_asignadas'))
        .filter(total_asignadas__gt=0)
        .order_by('-total_asignadas', 'nombre')
    )

    if policias.exists():
        for policia in policias:
            lineas.append(f'- {policia.nombre}: {policia.total_asignadas} incidencia(s) asignada(s)')
    else:
        lineas.append('- No hay incidencias asignadas a policías.')

    lineas.append('')
    lineas.append('6. UBICACIONES CON MÁS REPORTES')

    ubicaciones = (
        EIncidencia.objects
        .values('ubicacion')
        .annotate(total=Count('id_incidencia'))
        .order_by('-total')[:5]
    )

    if ubicaciones:
        for item in ubicaciones:
            lineas.append(f"- {item['ubicacion']}: {item['total']} reporte(s)")
    else:
        lineas.append('- No hay ubicaciones registradas.')

    lineas.append('')
    lineas.append('7. ÚLTIMAS INCIDENCIAS REGISTRADAS')

    recientes = (
        EIncidencia.objects
        .select_related('usuario', 'policia_asignado')
        .order_by('-fecha')[:10]
    )

    if recientes:
        for incidencia in recientes:
            fecha = timezone.localtime(incidencia.fecha).strftime('%d/%m/%Y %H:%M')
            policia = incidencia.policia_asignado.nombre if incidencia.policia_asignado else 'Sin asignar'
            lineas.append(f'- ID {incidencia.id_incidencia} | Estado: {incidencia.estado} | Fecha: {fecha}')
            lineas.append(f'  Ubicación: {incidencia.ubicacion}')
            lineas.append(f'  Reportado por: {incidencia.usuario.nombre}')
            lineas.append(f'  Policía asignado: {policia}')
            lineas.append(f'  Descripción: {incidencia.descripcion}')
            lineas.append('')
    else:
        lineas.append('- No hay incidencias recientes.')

    lineas.append('')
    lineas.append('8. OBSERVACIÓN AUTOMÁTICA')

    if pendientes > 0 and sin_asignar > 0:
        lineas.append('Existen incidencias pendientes y sin policía asignado. Se recomienda priorizar la asignación policial.')
    elif pendientes > 0:
        lineas.append('Existen incidencias pendientes. Se recomienda hacer seguimiento hasta su atención.')
    elif total > 0 and atendidas == total:
        lineas.append('Todas las incidencias registradas se encuentran atendidas.')
    else:
        lineas.append('No se detectan alertas críticas en el estado actual del sistema.')

    return '\n'.join(lineas)


@api_view(['GET', 'POST'])
def reportes_list_create(request):
    usuario, error = require_user(request)
    if error:
        return error

    if request.method == 'GET':
        queryset = EReporte.objects.select_related('usuario').all()
        if usuario.rol != 'ADMINISTRADOR':
            queryset = queryset.filter(usuario=usuario)
        return Response(EReporteSerializer(queryset, many=True).data)

    if usuario.rol != 'ADMINISTRADOR':
        return Response({'detail': 'Solo el administrador puede generar reportes globales.'}, status=status.HTTP_403_FORBIDDEN)

    detalle = request.data.get('detalle', '').strip()
    if not detalle:
        detalle = generar_detalle_reporte()

    reporte = EReporte.objects.create(usuario=usuario, detalle=detalle)
    return Response(EReporteSerializer(reporte).data, status=status.HTTP_201_CREATED)


@api_view(['GET'])
def geocode_address(request):
    usuario, error = require_user(request)
    if error:
        return error

    address = request.query_params.get('address', '')
    data = call_external_geocoder(address)
    return Response(data)


def flow_sign(params):
    secret_key = getattr(settings, 'FLOW_SECRET_KEY', '')
    keys = sorted(params.keys())

    to_sign = ''
    for key in keys:
        if key != 's' and params[key] is not None:
            to_sign += key + str(params[key])

    return hmac.new(
        secret_key.encode('utf-8'),
        to_sign.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()


def flow_request_post(endpoint, params):
    url = getattr(settings, 'FLOW_API_URL', 'https://www.flow.cl/api').rstrip('/') + endpoint
    params = {k: str(v) for k, v in params.items() if v is not None}
    params['s'] = flow_sign(params)

    data = urllib.parse.urlencode(params).encode('utf-8')

    req = urllib.request.Request(
        url,
        data=data,
        headers={
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'SeguridadArequipa/1.0',
        },
        method='POST'
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return json.loads(response.read().decode('utf-8'))
    except HTTPError as exc:
        body = exc.read().decode('utf-8', errors='ignore')
        return {'error': True, 'status_code': exc.code, 'detail': body}
    except URLError as exc:
        return {'error': True, 'detail': str(exc)}


def flow_request_get(endpoint, params):
    url_base = getattr(settings, 'FLOW_API_URL', 'https://www.flow.cl/api').rstrip('/') + endpoint
    params = {k: str(v) for k, v in params.items() if v is not None}
    params['s'] = flow_sign(params)

    query = urllib.parse.urlencode(params)

    req = urllib.request.Request(
        f'{url_base}?{query}',
        headers={'User-Agent': 'SeguridadArequipa/1.0'},
        method='GET'
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return json.loads(response.read().decode('utf-8'))
    except HTTPError as exc:
        body = exc.read().decode('utf-8', errors='ignore')
        return {'error': True, 'status_code': exc.code, 'detail': body}
    except URLError as exc:
        return {'error': True, 'detail': str(exc)}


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
