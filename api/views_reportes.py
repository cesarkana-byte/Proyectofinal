from django.db.models import Count
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import EUsuario, EIncidencia, EReporte
from .serializers import EReporteSerializer
from .services.auth_service import require_user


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
