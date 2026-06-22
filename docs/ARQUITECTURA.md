# Arquitectura del sistema

```text
Usuario web
   │
   ▼
Frontend React desacoplado
   │ consume HTTP/JSON
   ▼
Backend Django REST Framework
   │
   ├── Base de datos SQLite: EUsuario, EIncidencia, EReporte
   ├── API externa de mapas: Google Geocoding u OpenStreetMap Nominatim
   └── API de pago desacoplada: Stripe Checkout simulado
```

## Flujo de usuario

1. El usuario se registra o inicia sesión.
2. El frontend guarda un token firmado para mantener la sesión.
3. El usuario registra una incidencia con descripción y ubicación.
4. El backend consulta una API externa de mapas para obtener coordenadas.
5. La incidencia queda almacenada y aparece en el dashboard.
6. Policía o administrador actualiza el estado.
7. Administrador genera reportes y puede ejecutar el pago simulado de mantenimiento.
