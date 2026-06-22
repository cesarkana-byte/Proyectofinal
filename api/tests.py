from django.test import TestCase
from .models import EUsuario, EIncidencia
from .views import hash_password


class SeguridadApiTest(TestCase):
    def setUp(self):
        self.admin = EUsuario.objects.create(
            nombre='Admin Prueba',
            correo='admin@test.com',
            contrasena=hash_password('123456'),
            rol='ADMINISTRADOR',
        )

    def test_login_correcto(self):
        response = self.client.post('/api/login/', {'correo': 'admin@test.com', 'password': '123456'}, content_type='application/json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('token', response.json())

    def test_no_registra_incidencia_sin_login(self):
        response = self.client.post('/api/incidencias/', {'descripcion': 'Robo', 'ubicacion': 'Cercado'}, content_type='application/json')
        self.assertEqual(response.status_code, 401)

    def test_modelo_incidencia(self):
        incidencia = EIncidencia.objects.create(descripcion='Alerta sospechosa', ubicacion='Cercado', usuario=self.admin)
        self.assertEqual(incidencia.estado, 'PENDIENTE')
