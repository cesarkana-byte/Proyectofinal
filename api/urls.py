from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.health_check, name='health_check'),
    path('register/', views.register_user, name='register_user'),
    path('login/', views.login_user, name='login_user'),
    path('me/', views.me, name='me'),
    path('dashboard/', views.dashboard, name='dashboard'),
    path('users/', views.users_list, name='users_list'),
    path('incidencias/', views.incidencias_list_create, name='incidencias_list_create'),
    path('incidencias/<int:pk>/', views.incidencia_detail_update, name='incidencia_detail_update'),
    path('reportes/', views.reportes_list_create, name='reportes_list_create'),
    path('geocode/', views.geocode_address, name='geocode_address'),
    path('payments/create-session/', views.create_payment_session, name='create_payment_session'),
    path('payments/confirm/', views.confirm_payment, name='confirm_payment'),
]
