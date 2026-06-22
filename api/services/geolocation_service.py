import json
import urllib.parse
import urllib.request
from decimal import Decimal, InvalidOperation

from django.conf import settings


def parse_decimal(value):
    if value in (None, ''):
        return None

    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None


def call_external_geocoder(address: str):
    if not address:
        return None

    try:
        google_key = getattr(settings, 'GOOGLE_MAPS_API_KEY', '')

        if google_key:
            query = urllib.parse.urlencode({
                'address': address,
                'key': google_key,
            })
            url = f'https://maps.googleapis.com/maps/api/geocode/json?{query}'
            req = urllib.request.Request(
                url,
                headers={'User-Agent': 'SeguridadArequipa/1.0'}
            )

            with urllib.request.urlopen(req, timeout=8) as response:
                payload = json.loads(response.read().decode('utf-8'))

            if payload.get('status') == 'OK' and payload.get('results'):
                first = payload['results'][0]
                loc = first['geometry']['location']

                return {
                    'provider': 'Google Geocoding API',
                    'display_name': first.get('formatted_address', address),
                    'lat': loc.get('lat'),
                    'lon': loc.get('lng'),
                }

        query = urllib.parse.urlencode({
            'q': address + ', Arequipa, Peru',
            'format': 'json',
            'limit': 1,
        })
        url = f'https://nominatim.openstreetmap.org/search?{query}'
        req = urllib.request.Request(
            url,
            headers={'User-Agent': 'SeguridadArequipaAcademico/1.0'}
        )

        with urllib.request.urlopen(req, timeout=8) as response:
            payload = json.loads(response.read().decode('utf-8'))

        if payload:
            first = payload[0]
            return {
                'provider': 'OpenStreetMap Nominatim',
                'display_name': first.get('display_name', address),
                'lat': first.get('lat'),
                'lon': first.get('lon'),
            }

    except Exception as exc:
        return {
            'provider': 'Sin conexión externa',
            'error': str(exc),
            'lat': None,
            'lon': None,
            'display_name': address,
        }

    return {
        'provider': 'OpenStreetMap Nominatim',
        'error': 'Ubicación no encontrada',
        'lat': None,
        'lon': None,
        'display_name': address,
    }
