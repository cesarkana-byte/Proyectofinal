from django.contrib import admin
from .models import EUsuario, EIncidencia, EReporte


@admin.register(EUsuario)
class EUsuarioAdmin(admin.ModelAdmin):
    list_display = ('id_usuario', 'nombre', 'correo', 'rol', 'activo')
    search_fields = ('nombre', 'correo', 'rol')
    list_filter = ('rol', 'activo')


@admin.register(EIncidencia)
class EIncidenciaAdmin(admin.ModelAdmin):
    list_display = ('id_incidencia', 'ubicacion', 'estado', 'usuario', 'policia_asignado', 'fecha')
    search_fields = ('descripcion', 'ubicacion', 'estado')
    list_filter = ('estado', 'fecha')


@admin.register(EReporte)
class EReporteAdmin(admin.ModelAdmin):
    list_display = ('id_reporte', 'usuario', 'fecha_generacion')
    search_fields = ('detalle',)
