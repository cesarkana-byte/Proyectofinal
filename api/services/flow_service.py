import hashlib
import hmac
import json
import urllib.parse
import urllib.request
from urllib.error import HTTPError, URLError

from django.conf import settings


def flow_sign(params):
    secret_key = getattr(settings, 'FLOW_SECRET_KEY', '')
    keys = sorted(params.keys())
    to_sign = ''

    for key in keys:
        if key != 's' and params[key] is not None:
            to_sign += key + str(params[key])

    return hmac.new(
        secret_key.encode('utf-8'),
        to_sign.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()


def flow_request_post(endpoint, params):
    url = getattr(settings, 'FLOW_API_URL', 'https://www.flow.cl/api').rstrip('/') + endpoint
    params = {k: str(v) for k, v in params.items() if v is not None}
    params['s'] = flow_sign(params)
    data = urllib.parse.urlencode(params).encode('utf-8')

    req = urllib.request.Request(
        url,
        data=data,
        headers={
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'SeguridadArequipa/1.0',
        },
        method='POST'
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return json.loads(response.read().decode('utf-8'))
    except HTTPError as exc:
        body = exc.read().decode('utf-8', errors='ignore')
        return {'error': True, 'status_code': exc.code, 'detail': body}
    except URLError as exc:
        return {'error': True, 'detail': str(exc)}


def flow_request_get(endpoint, params):
    url_base = getattr(settings, 'FLOW_API_URL', 'https://www.flow.cl/api').rstrip('/') + endpoint
    params = {k: str(v) for k, v in params.items() if v is not None}
    params['s'] = flow_sign(params)
    query = urllib.parse.urlencode(params)

    req = urllib.request.Request(
        f'{url_base}?{query}',
        headers={'User-Agent': 'SeguridadArequipa/1.0'},
        method='GET'
    )

    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return json.loads(response.read().decode('utf-8'))
    except HTTPError as exc:
        body = exc.read().decode('utf-8', errors='ignore')
        return {'error': True, 'status_code': exc.code, 'detail': body}
    except URLError as exc:
        return {'error': True, 'detail': str(exc)}
