# Diagrama de Entidad Relación - Seguridad Ciudadana Arequipa

El proyecto mantiene las 3 entidades centrales del documento original:

```text
EUsuario
- id_usuario PK
- nombre
- correo UNIQUE
- contrasena
- rol
- activo
- fecha_registro

EIncidencia
- id_incidencia PK
- descripcion
- ubicacion
- latitud
- longitud
- fecha
- estado
- usuario_id FK -> EUsuario.id_usuario
- policia_asignado_id FK -> EUsuario.id_usuario

EReporte
- id_reporte PK
- fecha_generacion
- detalle
- usuario_id FK -> EUsuario.id_usuario
```

## Relaciones

```text
EUsuario 1 ----- N EIncidencia
EUsuario 1 ----- N EReporte
EUsuario 1 ----- N EIncidencia como policía asignado
```

## Justificación

- `EUsuario` permite registrar administradores, policías y ciudadanos.
- `EIncidencia` almacena toda emergencia o reporte ciudadano con estado y ubicación.
- `EReporte` permite generar reportes administrativos sin crear tablas innecesarias.
- El módulo de pago no modifica la base de datos principal, cumpliendo la regla de pago desacoplado.
