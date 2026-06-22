from rest_framework import serializers
from .models import EUsuario, EIncidencia, EReporte


class EUsuarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = EUsuario
        fields = ['id_usuario', 'nombre', 'correo', 'rol', 'activo', 'fecha_registro']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=4)

    class Meta:
        model = EUsuario
        fields = ['nombre', 'correo', 'password', 'rol']


class EIncidenciaSerializer(serializers.ModelSerializer):
    usuario_nombre = serializers.CharField(source='usuario.nombre', read_only=True)
    policia_nombre = serializers.CharField(source='policia_asignado.nombre', read_only=True)

    class Meta:
        model = EIncidencia
        fields = [
            'id_incidencia',
            'descripcion',
            'ubicacion',
            'latitud',
            'longitud',
            'fecha',
            'estado',
            'usuario',
            'usuario_nombre',
            'policia_asignado',
            'policia_nombre',
        ]
        read_only_fields = ['id_incidencia', 'fecha', 'usuario', 'usuario_nombre', 'policia_nombre']


class EReporteSerializer(serializers.ModelSerializer):
    usuario_nombre = serializers.CharField(source='usuario.nombre', read_only=True)

    class Meta:
        model = EReporte
        fields = ['id_reporte', 'fecha_generacion', 'detalle', 'usuario', 'usuario_nombre']
        read_only_fields = ['id_reporte', 'fecha_generacion', 'usuario', 'usuario_nombre']
