from .views_auth import register_user, login_user, me
from .views_dashboard import health_check, dashboard
from .views_usuarios import users_list
from .views_incidencias import incidencias_list_create, incidencia_detail_update
from .views_reportes import generar_detalle_reporte, reportes_list_create
from .views_geocode import geocode_address
from .views_pagos import create_payment_session, confirm_payment
