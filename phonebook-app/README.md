# Phonebook Application

A lightweight application for storing and managing phonebook contacts, with a FastAPI
backend, a Vue 3 frontend, PostgreSQL, Docker Compose, automated tests, and GitHub Actions CI/CD.

For code-oriented walkthroughs, see the [Phonebook knowledge bytes](docs/knowledge-bytes/README.md).

## 1. Project architecture

```text
phonebook-app/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI app, CORS, startup migration, / and /health
│   │   ├── auth.py              # Password hashing and JWT validation
│   │   ├── database.py          # DATABASE_URL loading, SQLAlchemy engine/session
│   │   ├── migrate.py           # Existing database auth/ownership migration
│   │   ├── models.py            # User and owner-scoped Contact tables
│   │   ├── schemas.py           # Contact, account, token, and profile schemas
│   │   ├── crud.py              # Database operations and duplicate detection
│   │   └── routes/              # /auth and authenticated /contacts endpoints
│   ├── tests/test_contacts.py   # Pytest suite using isolated in-memory SQLite
│   ├── Dockerfile               # Python image running Uvicorn on 0.0.0.0:8000
│   ├── .dockerignore            # Keeps .env, .venv and caches out of the image
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/          # ContactForm, ContactCard, SearchBar, ConfirmDialog, Navbar
│   │   ├── views/               # Dashboard, contacts, login, and registration views
│   │   ├── router/              # Vue Router routes and auth guards
│   │   ├── services/auth.js     # Shared reactive user and JWT session state
│   │   ├── services/api.js      # Axios client and profile requests
│   │   ├── test/                # Vitest setup and test router helper
│   │   └── **/*.spec.js         # Vitest + Vue Test Utils tests
│   ├── Dockerfile               # Multi-stage Node build + nginx static server
│   ├── .dockerignore
│   ├── nginx.conf               # SPA fallback + /api reverse proxy to backend:8000
│   ├── package.json
│   └── package-lock.json
├── .github/workflows/ci.yml     # Tests, builds, and optional GHCR publishing
├── docker-compose.yml           # frontend, backend, db services
├── docs/knowledge-bytes/        # Progressive project notes, including authentication
├── .env.example                 # Template for Docker Compose secrets
├── .gitignore
└── README.md
```

Request flow in Docker: browser → `:8080` (nginx serving Vue) → same-origin `/api/...`
proxied by nginx to `backend:8000` (FastAPI, internal Docker network) → `db:5432`
(PostgreSQL, internal Docker network). No CORS is needed for the containerized app.

## 2. Technologies used

- **Backend:** Python 3.14, FastAPI, Uvicorn, SQLAlchemy 2, Pydantic 2, psycopg2, python-dotenv, bcrypt, PyJWT, pytest, httpx
- **Frontend:** Vue 3, Vite, Axios, Vue Router, Vitest, Vue Test Utils, jsdom
- **Database:** PostgreSQL 18
- **Containers:** Official Python, Node.js, nginx, and PostgreSQL Docker images; Docker Compose
- **CI/CD:** GitHub Actions, GitHub Container Registry (GHCR, optional)

## 3. Prerequisites

- Git
- Python 3.14 and `pip` (for local backend development/tests)
- Node.js 22 and npm (for local frontend development/tests)
- PostgreSQL (local cluster only if running without Docker)
- Docker Engine and Docker Compose plugin (for containerized runs)

### Docker installation (if Docker is not installed)

On Ubuntu:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo \"$VERSION_CODENAME\") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
```

Log out and back in (or run `newgrp docker`) so your user can talk to the Docker daemon,
then verify with `docker --version` and `docker compose version`.

## 4. Environment variable configuration

Secrets are never committed. `.env` files are ignored by Git; only `.env.example` templates are tracked.

| Variable | Where | Purpose |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | Root `.env` (Docker Compose) | Password for the container's PostgreSQL user `phonebook_user`. Use URL-safe characters (`A-Z`, `a-z`, `0-9`, `-`, `_`, `.`, `~`) so `DATABASE_URL` stays valid. |
| `JWT_SECRET_KEY` | Root `.env` / `backend/.env` | Secret used to sign login JWTs. Set a long random value. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend env (optional) | Login token lifetime in minutes (default 1440). |
| `DATABASE_URL` | `backend/.env` or backend container env | Full SQLAlchemy connection string, e.g. `postgresql://phonebook_user:...@localhost:5433/phonebook_db` locally or `...@db:5432/phonebook_db` in Docker. An existing environment variable always wins over `backend/.env`. |
| `CORS_ORIGINS` | Backend container env (optional, local Vite dev only) | Comma-separated origins allowed by FastAPI when running `npm run dev` on port 5173. Not needed for Docker/Cloudflare because `/api` is same-origin. |
| `VITE_API_BASE_URL` | Root `.env` build arg (optional) | API base URL baked into the frontend bundle at build time. Keep `/api` (default) so nginx forwards requests on the same hostname (localhost or public Cloudflare URL). |

Setup for Docker Compose:

```bash
cp -n .env.example .env
# Set a strong POSTGRES_PASSWORD and JWT_SECRET_KEY in .env
```

Setup for local (non-Docker) backend:

```bash
cd backend
cp -n .env.example .env
# Edit .env and set DATABASE_URL for your local PostgreSQL on port 5433
```

## 5. How to run locally without Docker

Backend:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp -n .env.example .env   # set DATABASE_URL and a long random JWT_SECRET_KEY
uvicorn app.main:app --reload
```

Frontend (in a second terminal):

```bash
cd frontend
npm ci
npm run dev
```

To point the frontend at a different backend URL, set `VITE_API_BASE_URL` before starting Vite.

## 6. How to run using Docker Compose

```bash
cp -n .env.example .env    # set POSTGRES_PASSWORD and JWT_SECRET_KEY first
docker compose up --build
```

What happens:

- `db` runs `postgres:18` with data mounted at `/var/lib/postgresql` in named volume
  `phonebook_db_data`. Host port `5434` is bound to `127.0.0.1` only (container `5432`).
  It never touches your existing Ubuntu PostgreSQL cluster on port `5433`.
- `backend` builds from `backend/Dockerfile`, connects to `db:5432/phonebook_db`, and waits for
  the `db` health check (`pg_isready`) before starting. It listens on `0.0.0.0:8000` inside
  Docker; host port `8000` is bound to `127.0.0.1` only (for local Swagger/docs).
- `frontend` builds the Vue app (with `VITE_API_BASE_URL=/api`) and serves `dist/` via nginx
  on `localhost:8080` (the only port published to the network). Nginx proxies `/api/` to
  `http://backend:8000/`, stripping the `/api` prefix so FastAPI endpoints stay `/contacts`,
  `/health`, etc. It waits for the backend health check before starting.
- All three services share the `phonebook_network` bridge network; database port `5432` is not
  published to the host.

Check status and health:

```bash
docker compose ps
docker compose logs -f
```

## 7. How to run backend tests

Tests use a fresh in-memory SQLite database created via `create_app(database_engine=...,
initialize_database=False)` with a `get_db` dependency override. They never connect to your
development or production PostgreSQL database.

```bash
cd backend
.venv/bin/pytest -q
# or: pip install -r requirements.txt && pytest -q
```

Coverage: registration/login, current-user resolution for separate account tokens,
unauthenticated request rejection, owner isolation, create/list/get/update/delete, invalid input
(422), duplicate phone/email on create and update (400), and not-found scenarios (404).

## 8. How to run frontend tests

```bash
cd frontend
npm ci
npm run test          # single run (Vitest + jsdom + Vue Test Utils)
npm run test:watch    # watch mode
```

Coverage: form rendering and validation, account switching and sidebar state, route guards,
contact list rendering, search by name/phone, add/edit/delete interactions, and mocked API behavior.

## 9. Authentication flow

- `POST /auth/register` creates an account and returns a bearer JWT with the new user's profile.
- `POST /auth/login` verifies the email and password, then returns a bearer JWT and profile.
- `GET /auth/me` validates the bearer token and returns the profile for its JWT subject.
- Contact endpoints require `Authorization: Bearer <token>` and scope data to that user.
- The frontend stores the JWT in `phonebook_token`. It keeps the profile in shared reactive state
  and restores it from `/auth/me` after refresh instead of persisting a second profile copy.
- Logout removes the token and reactive profile. Router guards block guest navigation to protected
  pages; the backend remains the authorization boundary for contact data.

Tokens expire after `ACCESS_TOKEN_EXPIRE_MINUTES` (1440 minutes by default). An expired or invalid
token is cleared when a protected API request is rejected.

## 10. How to access the application

- Docker Compose UI: `http://localhost:8080` (also the only target of the Cloudflare Tunnel)
- Local Vite dev server: `http://localhost:5173`

Vue Router uses HTML5 history mode; `nginx.conf` forwards unknown paths to `index.html`
so refreshing `/contacts/1` works inside the container. API calls go to the same origin
at `/api/contacts`, `/api/health`, etc., and nginx forwards them to `backend:8000`.

## 11. How to access FastAPI Swagger documentation

- Interactive Swagger UI: `http://localhost:8000/docs` (loopback-only, not exposed via the tunnel)
- OpenAPI JSON: `http://localhost:8000/openapi.json`
- Health check: `http://localhost:8000/health` or `http://localhost:8080/api/health`
  (returns `{"status": "ok"}` when PostgreSQL is reachable)

## 12. How GitHub Actions works

`.github/workflows/ci.yml` triggers on pushes to `main` and pull requests targeting `main`:

1. `backend-tests`: checks out code, sets up Python 3.14 with pip caching, installs
   `backend/requirements.txt`, and runs `pytest -q`.
2. `frontend-tests`: sets up Node.js 22 with npm caching, installs from
   `frontend/package-lock.json` with `npm ci`, runs `npm run test`, and runs `npm run build`.
3. `docker-build` (`needs: [backend-tests, frontend-tests]`): builds both Docker images only if
   both test jobs passed.
4. `publish-ghcr` (`needs: [docker-build]`, pushes to `main` only): logs in with the built-in
   `GITHUB_TOKEN` and pushes `backend` and `frontend` images to GHCR at
   `ghcr.io/<owner>/<repo>/backend:latest` and `ghcr.io/<owner>/<repo>/frontend:latest`.
   No external secrets are used or stored in the workflow. Remove this job if you do not want
   automatic image publishing.

## 13. How to stop containers

```bash
docker compose down
```

This stops and removes the containers and network but **keeps** the `phonebook_db_data` volume
and all database data. `docker compose down -v` would delete the volume — do not use it unless
you intentionally want to start from an empty database.

## 14. How to preserve and back up PostgreSQL data

Data lives in the named Docker volume `phonebook_db_data` and is preserved across
`docker compose down` / `docker compose up --build`.

Create a SQL backup from the running container (password is read from your local `.env`):

```bash
set -a; source .env; set +a
docker compose exec -T -e PGPASSWORD="$POSTGRES_PASSWORD" db \
  pg_dump -U phonebook_user -d phonebook_db > phonebook_db_backup.sql
```

Restore into the Docker database:

```bash
set -a; source .env; set +a
docker compose exec -T -e PGPASSWORD="$POSTGRES_PASSWORD" db \
  psql -U phonebook_user -d phonebook_db < phonebook_db_backup.sql
```

Your existing Ubuntu PostgreSQL cluster on port `5433` is completely separate; its data is
never read, modified, or deleted by Docker Compose.

## 15. Exposing the app with Cloudflare Quick Tunnel (temporary public HTTPS)

Quick Tunnel gives a temporary `https://<random>.trycloudflare.com` URL with **no domain name
and no Cloudflare account**. It forwards only the frontend (`http://localhost:8080`);
nginx then proxies `/api` to the backend inside Docker.

### 1. Start Docker Compose

```bash
cd phonebook-app
cp -n .env.example .env   # set POSTGRES_PASSWORD and JWT_SECRET_KEY first
docker compose up --build -d
docker compose ps         # db, backend and frontend should be Up (healthy)
```

### 2. Install `cloudflared` on Ubuntu

User-local binary (no `sudo`, no system-wide changes):

```bash
mkdir -p ~/.local/bin
curl -fL -o ~/.local/bin/cloudflared \
  https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
chmod +x ~/.local/bin/cloudflared
~/.local/bin/cloudflared --version
```

Official apt repository (requires `sudo`, optional alternative):

```bash
curl -fsSL https://pkg.cloudflare.com/cloudflared.gpg | sudo gpg --dearmor -o /usr/share/keyrings/cloudflare-main.gpg
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update && sudo apt-get install -y cloudflared
```

### 3. Start the tunnel and get the public URL

```bash
~/.local/bin/cloudflared tunnel --url http://localhost:8080
```

The log prints a box with your temporary URL, for example:

```text
Your quick Tunnel has been created! Visit it at:
https://<random-words>.trycloudflare.com
```

Give that HTTPS URL to your teacher. The `cloudflared` process **must stay running**
(keep the terminal open, or run it detached with
`setsid nohup ~/.local/bin/cloudflared tunnel --url http://localhost:8080 > /tmp/cloudflared.log 2>&1 &`
and read the URL with `grep trycloudflare.com /tmp/cloudflared.log`).
Stopping the tunnel or closing the process invalidates the URL; a new run generates a new URL.

### 4. Stop the tunnel

```bash
pkill -f 'cloudflared tunnel --url http://localhost:8080'
```

Docker Compose containers can keep running (`docker compose down` stops them while
preserving the `phonebook_db_data` volume).

### 5. Security precautions

- Only the frontend (`0.0.0.0:8080`) is exposed through the tunnel. Backend `8000` and
  PostgreSQL `5434` are bound to `127.0.0.1` only, and there is **no tunnel to the database**.
- Registration and login are available to visitors with the temporary URL. Contact APIs require a
  valid JWT and each account can access only its own contacts. Set strong database and JWT secrets,
  and avoid entering real personal contact data in a temporary public demo.
- Quick Tunnels have no uptime guarantee, are temporary, and change on every restart. For
  permanent access use a named tunnel with a Cloudflare account and additional access controls
  (e.g. Cloudflare Access).

### 6. Troubleshooting

- **Local browser cannot resolve the `.trycloudflare.com` URL** while the teacher's computer
  can: some home router DNS servers fail to resolve new Quick Tunnel hostnames. Test with
  `nslookup <your-url-host> 1.1.1.1`, or use `curl --resolve <host>:443:<Cloudflare IP> https://<host>/api/health`.
- **Tunnel starts but page fails to load**: confirm `docker compose ps` shows all containers
  healthy and `curl http://localhost:8080/api/health` returns `{"status": "ok"}`.
- **API errors in the browser**: check that the built bundle uses `/api` (not `localhost:8000`)
  and inspect `docker compose logs frontend backend` and `/tmp/cloudflared.log`.
- **Port 8080 or 8000 already in use**: stop the conflicting local process before starting
  Docker Compose (`ss -ltnp | grep -E ':8080|:8000'`).

## Deployment preparation (optional)

- CI publishes container images to GHCR after tests pass on `main`, using only GitHub's built-in
  `GITHUB_TOKEN`. Pull an image with `docker pull ghcr.io/<owner>/<repo>/backend:latest`
  (make the package public in GitHub → Packages if needed).
- For remote deployment, create a `.env` on the target host (never commit it), copy
  `docker-compose.yml` and `.env.example`, set strong `POSTGRES_PASSWORD` and `JWT_SECRET_KEY`
  values, and run `docker compose up -d --build`. Keep `VITE_API_BASE_URL=/api` and expose only port `8080`
  behind a reverse proxy or tunnel pointing to `localhost:8080`.
- No paid cloud provider or hosting credentials are assumed. Choose a host first, then add
  deployment secrets or a deploy workflow for that provider if you want automatic deploys.

## Key changes explained

- **Backend Dockerfile**: installs from the existing `requirements.txt`, copies only `app/`,
  sets `PYTHONUNBUFFERED`, runs as a non-root user, and starts Uvicorn on `0.0.0.0:8000`.
  `DATABASE_URL` is injected at runtime, and `.dockerignore` prevents your local `backend/.env`
  (containing your real password) from entering the image.
- **Frontend Dockerfile and `nginx.conf`**: multi-stage build installs with `npm ci`, builds
  Vite with `VITE_API_BASE_URL=/api` (same-origin relative paths), and serves `dist/` with nginx.
  `location /api/` proxies to `http://backend:8000/` inside the Compose network (stripping
  `/api`), and `try_files` provides the Vue Router fallback. `frontend/.dockerignore` excludes
  `node_modules`, `dist`, and local env files.
- **CORS**: no special CORS configuration is needed in Docker or through Cloudflare because
  browser requests are same-origin (`/api`). Existing CORS defaults in `backend/app/main.py`
  remain only for local Vite development on port 5173.
- **Compose**: uses `db` as the backend hostname (never `localhost`), `postgres:18` with the
  volume mounted at `/var/lib/postgresql`, health checks and
  `depends_on: condition: service_healthy`, a named volume, and loopback-only host bindings
  for backend (`127.0.0.1:8000`) and db (`127.0.0.1:5434`) so only the frontend is public.
- **Tests**: backend tests use isolated SQLite; frontend tests add Vitest, Vue Test Utils, and
  jsdom as dev dependencies and `npm run test` / `npm run test:watch` scripts.
