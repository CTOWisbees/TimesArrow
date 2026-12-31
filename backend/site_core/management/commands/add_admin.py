from getpass import getpass

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.core.validators import validate_email


class Command(BaseCommand):
    help = 'Adds a person who can sign in to the admin portal, or sets a new password for them.'

    def add_arguments(self, parser):
        parser.add_argument('email')

    def handle(self, email, **options):
        email = email.strip().lower()
        password = getpass('Password (10 characters or more): ')
        try:
            validate_email(email)
            validate_password(password)
        except ValidationError as e:
            raise CommandError(' '.join(e.messages)) from None
        if password != getpass('Again: '):
            raise CommandError('The two passwords are different.')
        user, new = User.objects.get_or_create(username=email, defaults={'email': email})
        user.set_password(password)
        user.save()
        self.stdout.write(f"{email} {'can now sign in' if new else 'has a new password'}.")
