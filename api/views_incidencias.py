from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import EUsuario, EIncidencia
from .serializers import EIncidenciaSerializer
from .services.auth_service import require_user
from .services.geolocation_service import parse_decimal, call_external_geocoder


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
