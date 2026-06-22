# Lista de cotejo del proyecto - 20 puntos

| Nº | Criterio | Puntaje | Estado en el proyecto |
|---|---|---:|---|
| 1 | Despliegue en VPS en Internet | 2 | Preparado con configuración Gunicorn + Nginx. |
| 2 | Dominio en puerto 80 | 2 | Nginx escucha puerto 80 y redirige a HTTPS. |
| 3 | Uso de cifrado SSL | 2 | Configuración preparada para Let's Encrypt/Certbot. |
| 4 | Plataforma de usuarios | 2 | Registro, login y sesión con roles. |
| 5 | Dashboard o panel de control | 2 | Panel React con totales, mapa, reportes e incidencias. |
| 6 | Base de datos y documentación | 2 | SQLite + DER documentado. |
| 7 | Backend desacoplado | 2 | API REST Django separada. |
| 8 | Frontend desacoplado | 2 | React separado consumiendo la API. |
| 9 | Consumo de API externa | 3 | Geocodificación externa para afectar ubicación de incidencias. |
| 10 | API de pago desacoplada | 3 | Pago simulado tipo Stripe, separado del sistema principal. |

Total preparado: 20 puntos.

Nota: los criterios 1, 2 y 3 se evidencian completamente cuando el proyecto se sube a la VPS real, se configura el dominio y se ejecuta Certbot.
