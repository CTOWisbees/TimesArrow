import secrets

from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError

from site_core.models import Message, QuoteRequest, Service


class Command(BaseCommand):
    help = 'For a laptop only: a demo sign-in and a few sample requests.'

    def handle(self, **options):
        if not settings.DEBUG:
            raise CommandError('This only runs with DEBUG=True.')
        email, note = 'demo@example.com', settings.BASE_DIR / 'demo-login.txt'
        if not User.objects.filter(username=email).exists():
            password = secrets.token_urlsafe(12)
            User.objects.create_user(email, email, password)
            note.write_text(f'Local demo sign-in for the admin portal\n{email}\n{password}\n')
            note.chmod(0o600)
        if not QuoteRequest.objects.exists():

            def items(*slugs):
                return [
                    {k: getattr(s, k) for k in ('slug', 'name', 'plain', 'side', 'pile', 'price')}
                    for s in Service.objects.filter(slug__in=slugs)
                ]

            who = {'name': 'Example buyer'}
            QuoteRequest.objects.create(
                **who,
                company='Placeholder Capital',
                email='hello@example.com',
                items=items('compo', 'fund', 'train'),
            )
            QuoteRequest.objects.create(
                **who,
                company='Sample Advisers',
                email='office@example.com',
                plan_name='Premium',
                list_price=38999,
            )
            four = items('web', 'lead', 'crm', 'support')
            QuoteRequest.objects.create(
                **who,
                company='Example Wealth',
                email='buyer@example.com',
                offer=15000,
                items=four,
                list_price=sum(i['price'] or 0 for i in four),
            )
        if not Message.objects.exists():
            Message.objects.create(
                name='Example visitor',
                company='Sample Advisers',
                email='visitor@example.com',
                text='Can your compliance service work alongside our own compliance officer?',
            )
        self.stdout.write(f'Ready. The sign-in is in {note}')
