"""Small helpers shared by the public and admin views."""

import json
from datetime import timedelta
from functools import wraps

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.http import JsonResponse
from django.utils import timezone

from .models import Attempt


class Refused(Exception):
    """Raised anywhere in a view to answer with a plain message the visitor can act on."""

    def __init__(self, message, status=400):
        self.message, self.status = message, status


def view(*methods, staff=True):
    def wrap(fn):
        @wraps(fn)
        def run(request, *args, **kwargs):
            if request.method not in methods:
                return JsonResponse({'error': 'Not allowed.'}, status=405)
            if staff and not request.user.is_authenticated:
                return JsonResponse({'error': 'Please sign in.'}, status=401)
            try:
                answer = fn(request, *args, **kwargs)
            except Refused as e:
                return JsonResponse({'error': e.message}, status=e.status)
            response = answer if hasattr(answer, 'status_code') else JsonResponse(answer)
            response['Cache-Control'] = 'no-store'
            return response

        return run

    return wrap


def body(request):
    if request.content_type != 'application/json':
        raise Refused('Send JSON.', 415)
    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        raise Refused('That could not be read.') from None
    if not isinstance(data, dict):
        raise Refused('That could not be read.')
    return data


def text(data, key, label, most, required=True):
    value = data.get(key, '')
    if not isinstance(value, str):
        raise Refused(f'{label} is not valid.')
    value = value.replace('\x00', '').strip()
    if required and not value:
        raise Refused(f'{label} is missing.')
    if len(value) > most:
        raise Refused(f'{label} is too long. Keep it under {most} characters.')
    return value


def email(data, key='email', label='The email address', required=True):
    value = text(data, key, label, 254, required)
    if value:
        try:
            validate_email(value)
        except ValidationError:
            raise Refused(f'{label} does not look right.') from None
    return value


def rupees(value, label, least=0):
    if isinstance(value, bool) or not isinstance(value, int) or not least <= value <= 1_000_000_000:
        raise Refused(f'{label} is not a valid amount.')
    return value


def visitor(request):
    if settings.TRUST_PROXY:
        return request.META.get('HTTP_X_REAL_IP') or request.META['REMOTE_ADDR']
    return request.META['REMOTE_ADDR']


def limit(key, most, minutes):
    """Counts this try, and refuses once there have been too many."""
    since = timezone.now() - timedelta(minutes=minutes)
    Attempt.objects.filter(at__lt=timezone.now() - timedelta(days=1)).delete()
    if Attempt.objects.filter(key=key[:255], at__gte=since).count() >= most:
        raise Refused(f'Too many tries. Please wait {minutes} minutes and try again.', 429)
    Attempt.objects.create(key=key[:255])


def inr(n):
    """12345678 -> ₹1,23,45,678"""
    s = str(n)
    head, tail = s[:-3], s[-3:]
    parts = []
    while head:
        parts.insert(0, head[-2:])
        head = head[:-2]
    return '₹' + ','.join(parts + [tail])
