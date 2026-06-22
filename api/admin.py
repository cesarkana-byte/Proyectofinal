from django.contrib import admin
from .models import EUsuario, EIncidencia, EReporte


@admin.register(EUsuario)
class EUsuarioAdmin(admin.ModelAdmin):
    list_display = ('id_usuario', 'nombre', 'correo', 'rol', 'activo', 'fecha_registro')
    list_filter = ('rol', 'activo')
    search_fields = ('nombre', 'correo', 'rol')
    ordering = ('id_usuario',)


@admin.register(EIncidencia)
class EIncidenciaAdmin(admin.ModelAdmin):
    list_display = (
        'id_incidencia',
        'descripcion_corta',
        'ubicacion_corta',
        'estado',
        'usuario_nombre',
        'policia_nombre',
        'fecha',
    )
    list_filter = ('estado', 'fecha')
    search_fields = (
        'descripcion',
        'ubicacion',
        'usuario__nombre',
        'usuario__correo',
        'policia_asignado__nombre',
        'policia_asignado__correo',
    )
    ordering = ('-fecha',)
    readonly_fields = ('fecha',)

    def descripcion_corta(self, obj):
        if not obj.descripcion:
            return 'Sin descripción'
        return obj.descripcion[:60] + ('...' if len(obj.descripcion) > 60 else '')
    descripcion_corta.short_description = 'Descripción'

    def ubicacion_corta(self, obj):
        if not obj.ubicacion:
            return 'Sin ubicación'
        return obj.ubicacion[:60] + ('...' if len(obj.ubicacion) > 60 else '')
    ubicacion_corta.short_description = 'Ubicación'

    def usuario_nombre(self, obj):
        if obj.usuario:
            return obj.usuario.nombre
        return 'Sin usuario'
    usuario_nombre.short_description = 'Usuario'

    def policia_nombre(self, obj):
        if obj.policia_asignado:
            return obj.policia_asignado.nombre
        return 'Sin asignar'
    policia_nombre.short_description = 'Policía asignado'


@admin.register(EReporte)
class EReporteAdmin(admin.ModelAdmin):
    list_display = ('id_reporte', 'usuario_nombre', 'fecha_generacion', 'detalle_corto')
    search_fields = ('detalle', 'usuario__nombre', 'usuario__correo')
    ordering = ('-fecha_generacion',)

    def usuario_nombre(self, obj):
        if obj.usuario:
            return obj.usuario.nombre
        return 'Sin usuario'
    usuario_nombre.short_description = 'Usuario'

    def detalle_corto(self, obj):
        if not obj.detalle:
            return 'Sin detalle'
        return obj.detalle[:80] + ('...' if len(obj.detalle) > 80 else '')
    detalle_corto.short_description = 'Detalle'
