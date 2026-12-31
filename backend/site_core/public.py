"""What anyone can reach without signing in."""

import logging

from django.core.mail import EmailMessage
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

from .http import Refused, body, email, inr, limit, rupees, text, view, visitor
from .models import Content, Message, Plan, QuoteRequest, Service, Upload

log = logging.getLogger(__name__)
DEFAULTS = {'planPrices': True, 'itemPrices': False, 'offer': True, 'minCart': 14000, 'notify': ''}


def settings_now():
    saved = {c.key.split('.', 1)[1]: c.value for c in Content.objects.filter(key__startswith='settings.')}
    return {**DEFAULTS, **saved}


def service_json(s):
    return {
        'slug': s.slug,
        'name': s.name,
        'plain': s.plain,
        'detail': s.detail,
        'extra': s.extra,
        'side': s.side,
        'pile': s.pile,
        'price': s.price,
        'hidden': s.hidden,
        'plans': [p.code for p in s.plans.all()],
    }


def plan_json(p):
    return {'code': p.code, 'name': p.name, 'price': p.price, 'pick': p.pick}


def everything(services):
    return {
        'services': [service_json(s) for s in services.prefetch_related('plans')],
        'plans': [plan_json(p) for p in Plan.objects.all()],
        'text': {c.key: c.value for c in Content.objects.exclude(key__startswith='settings.')},
        'settings': settings_now(),
        'media': {u.slot: u.file.url for u in Upload.objects.all()},
    }


@view('GET', staff=False)
def site(request):
    data = everything(Service.objects.filter(hidden=False, deleted=False))
    data['settings'].pop('notify')
    # a price the admin has switched off never leaves the server
    if not data['settings']['itemPrices']:
        for s in data['services']:
            s['price'] = None
    if not data['settings']['planPrices']:
        for p in data['plans']:
            p['price'] = None
    return data


def tell_team(subject, lines, reply_to):
    to = settings_now()['notify']
    if not to:
        return
    try:
        EmailMessage(' '.join(subject.split()), '\n'.join(lines), to=[to], reply_to=[reply_to]).send()
    except Exception:
        log.exception('Could not email the team; the request is saved and shows in the admin portal')


def send_receipt(r, plan, show_price):
    """Tells the buyer their request arrived. Anyone can type any address into the form, so the email repeats
    none of the visitor's own words, and one address gets only a few an hour."""
    try:
        limit(f'receipt:{r.email.lower()}', 3, 60)
    except Refused:
        return
    if plan:
        asked = f'{plan.name} plan' + (f', {inr(plan.price)}' if show_price else '')
    else:
        asked = 'You asked about:'
    parts = [
        'Hello,',
        'We have your request.',
        '\n'.join([asked, *[f"- {i['name']}" for i in r.items]]),
        f'You suggested {inr(r.offer)}.' if r.offer else '',
        '\n'.join(r.extras),
        'Nothing has been charged. We will review it and reply by email.',
        'If you did not send this, you can ignore it.',
        'TimesArrow',
    ]
    team = settings_now()['notify']
    try:
        EmailMessage(
            'We have your request',
            '\n\n'.join(p for p in parts if p),
            to=[r.email],
            reply_to=[team] if team else None,
        ).send()
    except Exception:
        log.exception('Could not email the buyer a receipt; the request is saved')


def person(data):
    return {
        'name': text(data, 'name', 'Your name', 120),
        'company': text(data, 'company', 'Company', 160, required=False),
        'email': email(data),
    }


@csrf_exempt  # there is no session to misuse, and body() only takes JSON, which other sites cannot send
@view('POST', staff=False)
def send_request(request):
    data = body(request)
    if data.get('website'):  # a box people cannot see; only robots fill it
        return JsonResponse({'ok': True}, status=201)
    who = person(data)
    text(data, 'company', 'Company', 160)
    now = settings_now()

    slugs = data.get('items', [])
    if (
        not isinstance(slugs, list)
        or not all(isinstance(s, str) for s in slugs)
        or len(set(slugs)) != len(slugs)
    ):
        raise Refused('Your list could not be read. Please pick again.')
    code = text(data, 'plan', 'The plan', 50, required=False)
    plan = Plan.objects.filter(code=code).first() if code else None
    if code and not plan:
        raise Refused('That plan is no longer offered. Please pick again.')
    if plan and not plan.pick:
        slugs = []

    offered = Service.objects.filter(hidden=False, deleted=False)
    if plan:
        offered = offered.filter(plans=plan)
    chosen = sorted(offered.filter(slug__in=slugs), key=lambda s: slugs.index(s.slug))
    if len(chosen) != len(slugs):
        raise Refused('Something on your list is no longer offered. Please refresh the page and pick again.')

    offer = None
    if plan:
        if plan.pick and len(chosen) != plan.pick:
            raise Refused(f'Choose exactly {plan.pick}.')
        total, below = plan.price, False
    else:
        if not chosen:
            raise Refused('Tick at least one service first.')
        software = [s for s in chosen if s.side == 'tech']
        total = sum(s.price or 0 for s in chosen)
        below = bool(software) and total < now['minCart']
        if below and now['itemPrices']:
            raise Refused(
                f"The smallest order is {inr(now['minCart'])}. Add {inr(now['minCart'] - total)} more."
            )
        if data.get('offer') is not None and now['offer'] and software:
            offer = rupees(data['offer'], 'Your price', least=1)

    limit(f'form:{visitor(request)}', 20, 60)
    bought = offered if plan and not plan.pick else chosen
    made = QuoteRequest.objects.create(
        **who,
        plan_name=plan.name if plan else '',
        list_price=total,
        offer=offer,
        below_minimum=below,
        extras=[f'{s.name}: {s.extra}' for s in bought if s.extra],
        items=[
            {
                k: v
                for k, v in service_json(s).items()
                if k in ('slug', 'name', 'plain', 'side', 'pile', 'price')
            }
            for s in chosen
        ],
    )
    tell_team(
        f"New request from {made.company}",
        [
            f'{made.name}, {made.company}, {made.email}',
            '',
            *([f'{made.plan_name} plan, {inr(total)}'] if plan else []),
            *[f"- {i['name']}" for i in made.items],
            *(['', f'They suggest {inr(offer)}.'] if offer else []),
            *(['', *made.extras] if made.extras else []),
            '',
            'Answer it in the admin portal.',
        ],
        made.email,
    )
    send_receipt(made, plan, now['planPrices'])
    return JsonResponse({'ok': True}, status=201)


@csrf_exempt
@view('POST', staff=False)
def send_message(request):
    data = body(request)
    if data.get('website'):
        return JsonResponse({'ok': True}, status=201)
    who, words = person(data), text(data, 'text', 'Your question', 5000)
    limit(f'form:{visitor(request)}', 20, 60)
    made = Message.objects.create(**who, text=words)
    tell_team(
        f'New message from {made.name}',
        [f'{made.name}, {made.company or "no company given"}, {made.email}', '', words],
        made.email,
    )
    return JsonResponse({'ok': True}, status=201)
