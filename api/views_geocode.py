from rest_framework.decorators import api_view
from rest_framework.response import Response

from .services.auth_service import require_user
from .services.geolocation_service import call_external_geocoder


@api_view(['GET'])
def geocode_address(request):
    usuario, error = require_user(request)

    if error:
        return error

    address = request.query_params.get('address', '')
    data = call_external_geocoder(address)

    return Response(data)
