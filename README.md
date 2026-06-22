# PROYECTO_SEGURIDAD_AREQUIPA

Sistema web académico para la gestión de seguridad ciudadana en Arequipa.

La estructura respeta el esquema solicitado:

```text
PROYECTO_SEGURIDAD_AREQUIPA/
├── api/
├── backend/
├── frontend/
├── venv/
├── db.sqlite3
└── manage.py
```

## Usuarios demo

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@seguridad.pe | 123456 |
| Policía | policia@seguridad.pe | 123456 |
| Ciudadano | ciudadano@seguridad.pe | 123456 |

## Cumplimiento de la lista de cotejo

| Criterio | Cómo se cumple en el proyecto |
|---|---|
| 1. Despliegue en VPS | Se incluye `deploy/` con Gunicorn y Nginx para subirlo a una VPS. |
| 2. Dominio en puerto 80 | `deploy/nginx_seguridad_arequipa.conf` escucha puerto 80 y redirige a HTTPS. |
| 3. SSL | La configuración de Nginx deja preparado Certbot/Let's Encrypt. |
| 4. Plataforma de usuarios | Registro, login y sesión con token firmado usando la tabla `EUsuario`. |
| 5. Dashboard | React muestra panel con totales, incidencias, reportes, usuarios y mapa. |
| 6. BD y documentación | Base SQLite con tablas `EUsuario`, `EIncidencia`, `EReporte`; DER en `docs/DER.md`. |
| 7. Backend desacoplado | API REST en Django REST Framework dentro de `api/`. |
| 8. Frontend desacoplado | React separado en `frontend/`, consume API REST. |
| 9. API externa | Geocodificación externa con Google Maps si hay key; si no, OpenStreetMap/Nominatim. |
| 10. API de pago desacoplada | Módulo de pago simulado tipo Stripe en `/api/payments/`, sin tocar las tablas principales. |

## Ejecutar backend

```bash
cd PROYECTO_SEGURIDAD_AREQUIPA
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

En Linux/Mac:

```bash
source venv/bin/activate
```

## Ejecutar frontend

Abre otra terminal:

```bash
cd PROYECTO_SEGURIDAD_AREQUIPA/frontend
npm install
npm start
```

Luego entra a:

```text
http://localhost:3000
```

## Variables para VPS

Crea un archivo `.env` en la raíz:

```env
DJANGO_SECRET_KEY=cambia_esta_clave
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=tu-dominio.com,www.tu-dominio.com,IP_DE_TU_VPS
CORS_ALLOWED_ORIGINS=https://tu-dominio.com,https://www.tu-dominio.com
GOOGLE_MAPS_API_KEY=
STRIPE_PUBLIC_KEY=pk_test_simulado_seguridad_arequipa
STRIPE_SECRET_KEY=sk_test_simulado_seguridad_arequipa
```

## Endpoints principales

```text
POST /api/register/
POST /api/login/
GET  /api/dashboard/
GET  /api/users/
GET  /api/incidencias/
POST /api/incidencias/
PATCH /api/incidencias/<id>/
GET  /api/reportes/
POST /api/reportes/
GET  /api/geocode/?address=Plaza%20de%20Armas
POST /api/payments/create-session/
POST /api/payments/confirm/
```
