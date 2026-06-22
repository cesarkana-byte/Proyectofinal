# Generated for Proyecto Seguridad Arequipa
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name='EUsuario',
            fields=[
                ('id_usuario', models.BigAutoField(primary_key=True, serialize=False)),
                ('nombre', models.CharField(max_length=120)),
                ('correo', models.EmailField(max_length=254, unique=True)),
                ('contrasena', models.CharField(max_length=160)),
                ('rol', models.CharField(choices=[('ADMINISTRADOR', 'Administrador'), ('POLICIA', 'Policía'), ('CIUDADANO', 'Ciudadano')], default='CIUDADANO', max_length=20)),
                ('activo', models.BooleanField(default=True)),
                ('fecha_registro', models.DateTimeField(auto_now_add=True)),
            ],
            options={'db_table': 'EUsuario', 'ordering': ['id_usuario']},
        ),
        migrations.CreateModel(
            name='EIncidencia',
            fields=[
                ('id_incidencia', models.BigAutoField(primary_key=True, serialize=False)),
                ('descripcion', models.TextField()),
                ('ubicacion', models.CharField(max_length=255)),
                ('latitud', models.DecimalField(blank=True, decimal_places=7, max_digits=10, null=True)),
                ('longitud', models.DecimalField(blank=True, decimal_places=7, max_digits=10, null=True)),
                ('fecha', models.DateTimeField(auto_now_add=True)),
                ('estado', models.CharField(choices=[('PENDIENTE', 'Pendiente'), ('EN_ATENCION', 'En atención'), ('ATENDIDA', 'Atendida'), ('DESCARTADA', 'Descartada')], default='PENDIENTE', max_length=20)),
                ('policia_asignado', models.ForeignKey(blank=True, limit_choices_to={'rol': 'POLICIA'}, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='incidencias_asignadas', to='api.eusuario')),
                ('usuario', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='incidencias', to='api.eusuario')),
            ],
            options={'db_table': 'EIncidencia', 'ordering': ['-fecha']},
        ),
        migrations.CreateModel(
            name='EReporte',
            fields=[
                ('id_reporte', models.BigAutoField(primary_key=True, serialize=False)),
                ('fecha_generacion', models.DateTimeField(auto_now_add=True)),
                ('detalle', models.TextField()),
                ('usuario', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='reportes', to='api.eusuario')),
            ],
            options={'db_table': 'EReporte', 'ordering': ['-fecha_generacion']},
        ),
    ]
