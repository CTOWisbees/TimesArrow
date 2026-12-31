# TimesArrow website

The public site and its admin portal. Visitors pick a ready plan or tick the services they want, suggest a price, and send a request. The team answers it in the admin portal, and the buyer gets the answer by email.

## How it fits together

```
browser ── Next.js (frontend, port 3002) ── Django (backend, port 8002) ── database
```

The browser only ever talks to the frontend, which passes `/api` and `/media` on to the backend. Every price, plan and word on the public pages comes from the backend, so an edit in the admin portal shows on the next visit.

| Where | What is in it |
| --- | --- |
| `frontend/app/(public)/` | The public pages and their styles |
| `frontend/app/admin/` | The admin pages and their styles |
| `frontend/components/` | What those pages are built from, split into `public` and `admin` |
| `frontend/lib/content.ts` | Every piece of wording on the site, with its default |
| `frontend/lib/store.ts` | What a visitor has ticked |
| `backend/site_core/public.py` | The API anyone can reach: the catalogue, requests and messages |
| `backend/site_core/portal.py` | The API that needs a sign-in |
| `backend/site_core/models.py` | The database tables |
| `backend/site_core/catalogue.py` | The services and plans a new database starts with |
| `backend/site_project/settings.py` | Django settings |

## Run it locally

You need Node 22 or newer, Python 3.12 or newer, and two terminals.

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

## Check a change

```bash
cd backend
venv/bin/pip install -r requirements-dev.txt
venv/bin/ruff format .
venv/bin/ruff check .
DEBUG=True venv/bin/python manage.py test
```

```bash
cd frontend
npm run format
npm run lint
npm run types
npm run build
```

GitHub runs the same checks on every push to `main` and every pull request.

## Run it on a server

1. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env.local`, and fill them in.
2. Install both parts as above, but leave out `DEBUG=True`, and never run `demo`.
3. Prepare the database, add the first admin (it asks for a password), and start the backend:

   ```bash
   cd backend
   venv/bin/python manage.py migrate
   venv/bin/python manage.py add_admin name@example.com
   venv/bin/gunicorn site_project.wsgi --bind 127.0.0.1:8002 --workers 3
   ```

4. Build and start the frontend:

   ```bash
   cd frontend
   npm run build
   npm start -- -H 127.0.0.1
   ```

5. Put Nginx in front of the frontend. It should send visitors to HTTPS, set the `X-Real-IP` and `X-Forwarded-Proto` headers itself, set `client_max_body_size 26m`, and serve `/media/` from `backend/media/`, because Safari cannot play video from Django.

Use a process manager such as systemd to keep both running after a restart. Back up the database and `backend/media/`.

### Settings

Backend, as environment variables or in `backend/.env`:

| Name | What it is |
| --- | --- |
| `DEBUG` | `True` on a laptop only. Leave it out on a server. |
| `DJANGO_SECRET_KEY` | A long random value. Required on a server. |
| `ALLOWED_HOSTS` | The site's domain names, separated by commas. Add the backend's own host name too if it runs on another machine. |
| `FRONTEND_URL` | The public address, such as `https://example.com`. |
| `DATABASE_URL` | The PostgreSQL address. Required on a server; a laptop uses a local file instead. |
| `TRUST_PROXY` | `True` when Nginx is in front and sets `X-Real-IP` and `X-Forwarded-Proto`. |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | The mail server. `EMAIL_HOST` is required on a server. |
| `DEFAULT_FROM_EMAIL` | The sender buyers see. |

Frontend, set both when building and when running:

| Name | What it is |
| --- | --- |
| `BACKEND_URL` | The backend's address. |
| `SITE_URL` | The public address, such as `https://example.com`. Link previews and the sitemap use it. |
