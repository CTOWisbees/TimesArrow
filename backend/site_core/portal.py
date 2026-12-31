"""The admin portal's API. Every view here needs a sign-in unless it says staff=False."""

import io
import logging
import re
import uuid

from django.conf import settings
from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.mail import EmailMessage
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify
from django.views.decorators.csrf import ensure_csrf_cookie
from PIL import Image, ImageOps

from .http import Refused, body, email, inr, limit, rupees, text, view, visitor
from .models import Content, Message, Plan, QuoteRequest, Service, Upload
from .public import everything, plan_json, service_json, settings_now

log = logging.getLogger(__name__)
PAGE = 25


# signing in


@ensure_csrf_cookie
@view('GET', staff=False)
def me(request):
    return {'email': request.user.email if request.user.is_authenticated else ''}


@view('POST', staff=False)
def sign_in(request):
    data = body(request)
    address, ip = text(data, 'email', 'Email', 254).lower(), visitor(request)
    limit(f'login:{ip}', 40, 15)
    limit(f'login:{ip}:{address}', 8, 15)
    password = data.get('password')
    user = authenticate(request, username=address, password=password) if isinstance(password, str) else None
    if not user:
        raise Refused('That email and password do not match.')
    login(request, user)
    return {'email': user.email}


@view('POST', staff=False)
def sign_out(request):
    logout(request)
    return {'ok': True}


@view('POST')
def change_password(request):
    data = body(request)
    limit(f'password:{request.user.pk}', 8, 15)
    if not isinstance(data.get('old'), str) or not request.user.check_password(data['old']):
        raise Refused('Your current password is not right.')
    new = data.get('new')
    if not isinstance(new, str):
        raise Refused('Type a new password.')
    try:
        validate_password(new, request.user)
    except ValidationError as e:
        raise Refused(' '.join(e.messages)) from None
    request.user.set_password(new)
    request.user.save()
    update_session_auth_hash(request, request.user)
    return {'ok': True}


# requests and messages


def person_json(o):
    return {
        'id': o.pk,
        'at': o.created_at.isoformat(),
        'name': o.name,
        'company': o.company,
        'email': o.email,
        'status': o.status,
    }


def request_json(r):
    return {
        **person_json(r),
        'plan': r.plan_name,
        'items': r.items,
        'list': r.list_price,
        'offer': r.offer,
        'quoted': r.quoted,
        'extras': r.extras,
        'below': r.below_minimum,
    }


def page(request, Model, to_json):
    rows, before = Model.objects.all(), request.GET.get('before', '')
    if request.GET.get('show') == 'waiting':
        rows = rows.filter(status='New')
    elif request.GET.get('show') == 'answered':
        rows = rows.exclude(status='New')
    if before:
        if not before.isdecimal() or len(before) > 18:
            raise Refused('That page does not exist.')
        rows = rows.filter(pk__lt=int(before))
    rows = list(rows[: PAGE + 1])
    return {
        'rows': [to_json(r) for r in rows[:PAGE]],
        'more': len(rows) > PAGE,
        'waiting': Model.objects.filter(status='New').count(),
    }


@view('GET')
def requests(request):
    return page(request, QuoteRequest, request_json)


@view('GET')
def messages(request):
    return page(request, Message, lambda m: {**person_json(m), 'text': m.text})


@view('GET')
def waiting(request):
    return {
        'requests': QuoteRequest.objects.filter(status='New').count(),
        'messages': Message.objects.filter(status='New').count(),
    }


def locked(Model, pk):
    row = Model.objects.select_for_update().filter(pk=pk).first()
    if not row:
        raise Refused('That is no longer here.', 404)
    return row


def answer_words(r, status, price, note):
    """The email the buyer gets. The portal shows the same words before anything is sent."""
    asked = (
        f'the {r.plan_name} plan'
        if r.plan_name
        else f"{len(r.items)} service{'' if len(r.items) == 1 else 's'}"
    )
    line = {
        'Accepted': f'Good news: we accept your price of {inr(r.offer or 0)} for {asked}.',
        'Confirmed': f'Your order for {asked} at {inr(r.list_price)} is confirmed.',
        'Declined': f'Thank you for asking about {asked}. We are not able to take this on.',
        'Priced': f'Thank you for asking about {asked}. Our price is {inr(price or 0)}.',
    }[status]
    end = '' if status == 'Declined' else 'Reply to this email and we will agree the details with you.'
    names = [f"- {i['name']}" for i in r.items]
    extras = '' if status == 'Declined' else '\n'.join(r.extras)
    return '\n\n'.join(
        p for p in (f'Hello {r.name},', line, '\n'.join(names), extras, note, end, 'TimesArrow') if p
    )


def read_answer(r, data):
    status = data.get('status')
    allowed = (
        ['Confirmed', 'Declined']
        if r.plan_name
        else ['Priced', 'Declined'] + (['Accepted'] if r.offer else [])
    )
    if status not in allowed:
        raise Refused('That answer does not fit this request.')
    price = rupees(data.get('price'), 'Our price', least=1) if status == 'Priced' else None
    return status, price, text(data, 'note', 'Your note', 2000, required=False)


@view('POST')
def preview_answer(request, pk):
    r = QuoteRequest.objects.filter(pk=pk).first()
    if not r:
        raise Refused('That is no longer here.', 404)
    return {'to': r.email, 'body': answer_words(r, *read_answer(r, body(request)))}


@view('POST')
def answer_request(request, pk):
    data = body(request)
    with transaction.atomic():
        r = locked(QuoteRequest, pk)
        if data.get('status') == 'New':
            r.status, r.quoted, r.answered_at, r.answered_by = 'New', None, None, None
            r.save()
            return request_json(r)
        if r.status != 'New':
            raise Refused('Someone has already answered this. Reopen it first.', 409)
        status, price, note = read_answer(r, data)
        words, team = answer_words(r, status, price, note), settings_now()['notify']
        try:
            EmailMessage(
                'Your request to TimesArrow', words, to=[r.email], reply_to=[team] if team else None
            ).send()
        except Exception as e:
            log.exception('Could not email the buyer')
            raise Refused(
                'The email could not be sent, so nothing was changed. Please try again.', 502
            ) from e
        r.status, r.quoted, r.answered_at, r.answered_by = status, price, timezone.now(), request.user
        r.save()
    return request_json(r)


@view('POST')
def answer_message(request, pk):
    status = body(request).get('status')
    if status not in ('New', 'Answered'):
        raise Refused('That is not a valid status.')
    with transaction.atomic():
        m = locked(Message, pk)
        done = status == 'Answered'
        m.status, m.answered_at, m.answered_by = (
            status,
            timezone.now() if done else None,
            request.user if done else None,
        )
        m.save()
    return person_json(m)


# services, plans, words and settings


@view('GET')
def catalogue(request):
    return everything(Service.objects.filter(deleted=False))


def fill_service(s, data):
    for key, label, most, required in (
        ('name', 'The proper name', 120, True),
        ('plain', 'What visitors read', 120, False),
        ('detail', 'What they get', 1000, False),
        ('extra', 'The extra cost', 200, False),
    ):
        if key in data:
            setattr(s, key, text(data, key, label, most, required))
    for key, choices in (('pile', Service.PILES), ('side', Service.SIDES)):
        if key in data and (key == 'pile' or not s.pk):
            if data[key] not in [c for c, _ in choices]:
                raise Refused('Pick one from the list.')
            setattr(s, key, data[key])
    for key in ('hidden', 'deleted'):
        if key in data:
            if not isinstance(data[key], bool):
                raise Refused('That is not valid.')
            setattr(s, key, data[key])
    if data.get('price') is not None:
        if s.side != 'tech':
            raise Refused('Work done by people is priced per request.')
        s.price = rupees(data['price'], 'The price') or None
    elif 'price' in data:
        s.price = None
    codes = data.get('plans')
    if codes is not None and (not isinstance(codes, list) or s.side != 'tech' and codes):
        raise Refused('Only software can be part of a plan.')
    s.save()
    if codes is not None:
        found = [p for p in Plan.objects.all() if p.code in codes]
        s.plans.set(found)


@view('POST')
def add_service(request):
    data = body(request)
    for key in ('name', 'pile', 'side'):
        if not data.get(key):
            raise Refused('Give it a name, a pile, and who does the work.')
    s = Service(order=Service.objects.count() + 1)
    s.slug = f"{slugify(str(data['name']))[:38] or 'service'}-{uuid.uuid4().hex[:6]}"
    with transaction.atomic():
        fill_service(s, data)
    return service_json(s)


@view('PATCH')
def edit_service(request, slug):
    data = body(request)
    with transaction.atomic():
        s = Service.objects.select_for_update().filter(slug=slug).first()
        if not s:
            raise Refused('That service is no longer here.', 404)
        fill_service(s, data)
    return service_json(s)


@view('PATCH')
def edit_plan(request, slug):
    data, p = body(request), Plan.objects.filter(code=slug).first()
    if not p:
        raise Refused('That plan is no longer here.', 404)
    if 'name' in data:
        p.name = text(data, 'name', 'The name', 60)
    if 'price' in data:
        p.price = rupees(data['price'], 'The price')
    p.save()
    return plan_json(p)


KEY = re.compile(r'^(home|custom|about|contact|privacy|terms|pic)\.\w{1,40}$')


def check_words(key, value):
    if not KEY.match(key):
        raise Refused('That text has no place on the site.')
    if isinstance(value, list):
        ok = len(value) <= 60 and all(
            isinstance(r, dict)
            and set(r) == {'a', 'b'}
            and all(isinstance(v, str) and len(v) <= 5000 for v in r.values())
            for r in value
        )
    else:
        ok = isinstance(value, str) and len(value) <= 5000
    if not ok:
        raise Refused('That text is too long or not valid.')


def keep(prefix, data, user):
    with transaction.atomic():
        for key, value in data.items():
            Content.objects.update_or_create(key=prefix + key, defaults={'value': value, 'updated_by': user})


@view('PUT')
def edit_text(request):
    data = body(request)
    for key, value in data.items():
        check_words(key, value)
    keep('', data, request.user)
    return {'ok': True}


@view('PATCH')
def edit_settings(request):
    data = body(request)
    for key, value in data.items():
        if key in ('planPrices', 'itemPrices', 'offer'):
            if not isinstance(value, bool):
                raise Refused('That is not valid.')
        elif key == 'minCart':
            rupees(value, 'The smallest order')
        elif key == 'notify':
            data[key] = email(data, 'notify', required=False)
        else:
            raise Refused('That setting does not exist.')
    keep('settings.', data, request.user)
    return settings_now()


# pictures and the intro video

PICTURES = ('worried', 'calm', 'talk')


def read_picture(raw):
    """Re-drawn as WebP, so nothing but pixels from the uploaded file reaches visitors."""
    try:
        with Image.open(raw, formats=['JPEG', 'PNG', 'WEBP', 'GIF']) as im:
            if im.width * im.height > 50_000_000:
                raise Refused('That picture is too large. Use one under 50 megapixels.')
            im = ImageOps.exif_transpose(im)
            im = im.convert('RGBA' if im.has_transparency_data else 'RGB')
            im.thumbnail((1600, 1600))
            out = io.BytesIO()
            im.save(out, 'WEBP', quality=88)
    except Refused:
        raise
    except Exception:
        raise Refused('That file is not a picture we can use. Try a JPG, PNG or WebP.') from None
    return out.getvalue(), 'webp'


def read_video(raw):
    start = raw.read(16)
    raw.seek(0)
    kind = 'mp4' if start[4:8] == b'ftyp' else 'webm' if start[:4] == b'\x1a\x45\xdf\xa3' else ''
    if not kind:
        raise Refused('That file is not a video we can use. Try an MP4 or WebM.')
    return raw.read(), kind


@view('POST', 'DELETE')
def media(request, slot):
    if slot != 'video' and slot not in PICTURES:
        raise Refused('There is no such picture on the site.')
    old = Upload.objects.filter(slot=slot).first()
    if request.method == 'DELETE':
        if old:
            old.delete()
            old.file.delete(save=False)
        return {'url': None}
    raw = request.FILES.get('file')
    if not raw:
        raise Refused('Choose a file first.')
    most = 24 if slot == 'video' else 12
    if raw.size > most * 1024 * 1024:
        raise Refused(f'That file is too large. Keep it under {most} MB.')
    data, ending = read_video(raw) if slot == 'video' else read_picture(raw)
    before = old.file.name if old else ''
    new = old or Upload(slot=slot)
    # a fresh name each time, so no browser keeps showing the old one
    new.file.save(f'{slot}-{uuid.uuid4().hex[:10]}.{ending}', ContentFile(data))
    if before:
        new.file.storage.delete(before)
    return {'url': settings.MEDIA_URL + new.file.name}
