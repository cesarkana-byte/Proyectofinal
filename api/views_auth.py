from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import EUsuario
from .serializers import EUsuarioSerializer
from .services.auth_service import hash_password, create_token, require_user


@api_view(['POST'])
def register_user(request):
    nombre = request.data.get('nombre', '').strip()
    correo = request.data.get('correo', '').strip().lower()
    password = request.data.get('password', request.data.get('contrasena', ''))
    rol = request.data.get('rol', 'CIUDADANO').upper()

    if rol not in ['ADMINISTRADOR', 'POLICIA', 'CIUDADANO']:
        return Response({'detail': 'Rol inválido.'}, status=status.HTTP_400_BAD_REQUEST)

    if not nombre or not correo or not password:
        return Response({'detail': 'Nombre, correo y contraseña son obligatorios.'}, status=status.HTTP_400_BAD_REQUEST)

    if EUsuario.objects.filter(correo=correo).exists():
        return Response({'detail': 'Ya existe un usuario con ese correo.'}, status=status.HTTP_400_BAD_REQUEST)

    usuario = EUsuario.objects.create(
        nombre=nombre,
        correo=correo,
        contrasena=hash_password(password),
        rol=rol
    )

    return Response({
        'usuario': EUsuarioSerializer(usuario).data,
        'token': create_token(usuario)
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
def login_user(request):
    correo = request.data.get('correo', '').strip().lower()
    password = request.data.get('password', request.data.get('contrasena', ''))

    try:
        usuario = EUsuario.objects.get(correo=correo, activo=True)
    except EUsuario.DoesNotExist:
        return Response({'detail': 'Credenciales incorrectas.'}, status=status.HTTP_401_UNAUTHORIZED)

    if usuario.contrasena != hash_password(password):
        return Response({'detail': 'Credenciales incorrectas.'}, status=status.HTTP_401_UNAUTHORIZED)

    return Response({
        'usuario': EUsuarioSerializer(usuario).data,
        'token': create_token(usuario)
    })


@api_view(['GET'])
def me(request):
    usuario, error = require_user(request)

    if error:
        return error

    return Response({'usuario': EUsuarioSerializer(usuario).data})
