from django.db.models import Count
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import EUsuario, EIncidencia, EReporte
from .serializers import EUsuarioSerializer, EIncidenciaSerializer
from .services.auth_service import require_user


@api_view(['GET'])
def health_check(request):
    return Response({'status': 'ok', 'service': 'API Seguridad Ciudadana Arequipa'})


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

    recientes = EIncidenciaSerializer(
        incidencias_base.distinct().order_by('-fecha')[:5],
        many=True
    ).data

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
