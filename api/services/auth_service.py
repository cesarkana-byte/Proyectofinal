import hashlib

from django.core import signing
from rest_framework import status
from rest_framework.response import Response

from api.models import EUsuario


TOKEN_SALT = 'proyecto-seguridad-arequipa-token'


def hash_password(password: str) -> str:
    return 'sha256$' + hashlib.sha256(password.encode('utf-8')).hexdigest()


def create_token(usuario: EUsuario) -> str:
    return signing.dumps(
        {'id_usuario': usuario.id_usuario, 'rol': usuario.rol},
        salt=TOKEN_SALT
    )


def get_auth_user(request):
    header = request.headers.get('Authorization', '')

    if header.startswith('Bearer '):
        token = header.replace('Bearer ', '').strip()
        try:
            data = signing.loads(token, salt=TOKEN_SALT, max_age=60 * 60 * 24)
            return EUsuario.objects.get(id_usuario=data['id_usuario'], activo=True)
        except Exception:
            return None

    user_id = request.headers.get('X-User-Id')
    if user_id:
        try:
            return EUsuario.objects.get(id_usuario=user_id, activo=True)
        except Exception:
            return None

    return None


def require_user(request):
    usuario = get_auth_user(request)

    if not usuario:
        return None, Response(
            {'detail': 'No autenticado o sesión vencida.'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    return usuario, None


def require_roles(usuario, roles):
    if usuario.rol not in roles:
        return Response(
            {'detail': 'No tiene permisos para esta acción.'},
            status=status.HTTP_403_FORBIDDEN
        )

    return None
