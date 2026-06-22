from django.db import models


class EUsuario(models.Model):
    ROLES = [
        ('ADMINISTRADOR', 'Administrador'),
        ('POLICIA', 'Policía'),
        ('CIUDADANO', 'Ciudadano'),
    ]

    id_usuario = models.BigAutoField(primary_key=True)
    nombre = models.CharField(max_length=120)
    correo = models.EmailField(unique=True)
    contrasena = models.CharField(max_length=160)
    rol = models.CharField(max_length=20, choices=ROLES, default='CIUDADANO')
    activo = models.BooleanField(default=True)
    fecha_registro = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'EUsuario'
        ordering = ['id_usuario']

    def __str__(self):
        return f'{self.nombre} - {self.rol}'


class EIncidencia(models.Model):
    ESTADOS = [
        ('PENDIENTE', 'Pendiente'),
        ('EN_ATENCION', 'En atención'),
        ('ATENDIDA', 'Atendida'),
        ('DESCARTADA', 'Descartada'),
    ]

    id_incidencia = models.BigAutoField(primary_key=True)
    descripcion = models.TextField()
    ubicacion = models.CharField(max_length=255)
    latitud = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    longitud = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    fecha = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=20, choices=ESTADOS, default='PENDIENTE')
    usuario = models.ForeignKey(EUsuario, related_name='incidencias', on_delete=models.CASCADE)
    policia_asignado = models.ForeignKey(
        EUsuario,
        related_name='incidencias_asignadas',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        limit_choices_to={'rol': 'POLICIA'},
    )

    class Meta:
        db_table = 'EIncidencia'
        ordering = ['-fecha']

    def __str__(self):
        return f'Incidencia {self.id_incidencia} - {self.estado}'


class EReporte(models.Model):
    id_reporte = models.BigAutoField(primary_key=True)
    fecha_generacion = models.DateTimeField(auto_now_add=True)
    detalle = models.TextField()
    usuario = models.ForeignKey(EUsuario, related_name='reportes', on_delete=models.CASCADE)

    class Meta:
        db_table = 'EReporte'
        ordering = ['-fecha_generacion']

    def __str__(self):
        return f'Reporte {self.id_reporte}'
