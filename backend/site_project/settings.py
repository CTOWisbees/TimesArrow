"""Everything that differs between a laptop and the server comes from environment variables."""

import os
from pathlib import Path

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')


def flag(name, default=False):
    return os.environ.get(name, str(default)).strip().lower() in ('true', '1', 'yes')


def names(name, default=''):
    return [v.strip() for v in os.environ.get(name, default).split(',') if v.strip()]


DEBUG = flag('DEBUG')
SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY') or ('only-for-local-development' if DEBUG else '')
if not SECRET_KEY:
    raise ImproperlyConfigured('Set DJANGO_SECRET_KEY, or DEBUG=True on a laptop')

# The frontend calls this backend by its local address, so that one always has to be allowed.
ALLOWED_HOSTS = ['localhost', '127.0.0.1', *names('ALLOWED_HOSTS')]
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3002').rstrip('/')
CSRF_TRUSTED_ORIGINS = [FRONTEND_URL] + (['http://localhost:3002', 'http://127.0.0.1:3002'] if DEBUG else [])

# True only behind Nginx, which must set X-Real-IP and X-Forwarded-Proto itself.
TRUST_PROXY = flag('TRUST_PROXY')
if TRUST_PROXY:
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

INSTALLED_APPS = [
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'site_core',
]
MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
]
ROOT_URLCONF = 'site_project.urls'
WSGI_APPLICATION = 'site_project.wsgi.application'
APPEND_SLASH = False

# Where the data is kept. On a laptop DATABASE_URL is not set, so it is one file, site.sqlite3.
# On a server it must be the address of a PostgreSQL database. Without this check a server that is
# missing the setting would quietly save real requests in a local file.
DATABASE_URL = os.environ.get('DATABASE_URL', '')
if not DATABASE_URL:
    if not DEBUG:
        raise ImproperlyConfigured('Set DATABASE_URL to the PostgreSQL address')
    DATABASE_URL = f'sqlite:///{BASE_DIR / "site.sqlite3"}'
DATABASES = {
    'default': dj_database_url.parse(
        DATABASE_URL,
        conn_max_age=60,  # keep a connection open for a minute instead of opening one per visit
        conn_health_checks=True,  # and check it still works before using it again
    )
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 10}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]
SESSION_COOKIE_AGE = 60 * 60 * 24 * 7
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_NAME = 'timesarrow_session'
CSRF_COOKIE_NAME = 'timesarrow_csrf'

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Kolkata'
USE_TZ = True
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
DATA_UPLOAD_MAX_MEMORY_SIZE = 1024 * 1024

# On a laptop with no mail server set, emails are written to sent_emails/ and nothing is sent.
EMAIL_HOST = os.environ.get('EMAIL_HOST', '')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT') or 587)
EMAIL_USE_TLS = flag('EMAIL_USE_TLS', True)
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'TimesArrow <no-reply@example.com>')
if not EMAIL_HOST:
    if not DEBUG:
        raise ImproperlyConfigured('Set EMAIL_HOST, or buyers will never get an answer')
    EMAIL_BACKEND = 'django.core.mail.backends.filebased.EmailBackend'
    EMAIL_FILE_PATH = BASE_DIR / 'sent_emails'

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'root': {'handlers': ['console'], 'level': 'INFO'},
}
