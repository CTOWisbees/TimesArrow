# TimesArrow website

The public site and its admin portal. Visitors pick a ready plan or tick the services they want, suggest a price, and send a request. The team answers it in the admin portal, and the buyer gets the answer by email.

- `frontend/`: Next.js 16 and React 19. Serves the public pages and `/admin`.
- `backend/`: Django 5 with plain JSON views. Holds the data, checks every request and sends the emails.

## Run it locally

You need Node 22, Python 3.12 and two terminals.

```bash
cd backend
python3 -m venv venv
venv/bin/pip install -r requirements.txt
DEBUG=True venv/bin/python manage.py migrate
DEBUG=True venv/bin/python manage.py demo
DEBUG=True venv/bin/python manage.py runserver 8002
```

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3002, and http://localhost:3002/admin for the portal. `demo` adds sample requests and writes a local sign-in to `backend/demo-login.txt`. No real email is sent locally; each one is written to a file in `backend/sent_emails/`.

Prices of single services are hidden from visitors, so they are not in this repository. Put them in `backend/prices.json`, such as `{"web": 1000}`, before the first `migrate`, or type them in the admin portal later.

Run the backend tests with `DEBUG=True venv/bin/python manage.py test`, and the frontend checks with `npm run lint` and `npm run build`.

## Settings for a server

Backend, as environment variables or in `backend/.env`:

| Name | What it is |
| --- | --- |
| `DJANGO_SECRET_KEY` | A long random value. Required. |
| `ALLOWED_HOSTS` | The site's domain names, separated by commas. |
| `FRONTEND_URL` | The public address, such as `https://example.com`. |
| `DATABASE_URL` | The PostgreSQL address. |
| `TRUST_PROXY` | `True` when Nginx is in front and sets `X-Real-IP` and `X-Forwarded-Proto`. |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | The mail server. `EMAIL_HOST` is required. |
| `DEFAULT_FROM_EMAIL` | The sender buyers see. |

Frontend, set both when building and when running:

| Name | What it is |
| --- | --- |
| `BACKEND_URL` | The backend's address. |
| `SITE_URL` | The public address, such as `https://example.com`. Link previews and the sitemap use it. |

Create the first admin with `venv/bin/python manage.py add_admin name@example.com`; it asks for a password. Never run `demo` on a server.

Nginx should send visitors to HTTPS, set `client_max_body_size 26m`, and serve `/media/` from `backend/media/` itself, because Safari cannot play video from Django.
