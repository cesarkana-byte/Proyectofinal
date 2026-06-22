from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import EUsuario
from .serializers import EUsuarioSerializer
from .services.auth_service import require_user, require_roles


@api_view(['GET'])
def users_list(request):
    usuario, error = require_user(request)

    if error:
        return error

    permiso = require_roles(usuario, ['ADMINISTRADOR'])

    if permiso:
        return permiso

    return Response(EUsuarioSerializer(EUsuario.objects.all(), many=True).data)
