# 01 — Project overview

## Byte 1: What the application does
**Builds on:** None — starting point.

**In plain terms:** The Phonebook application manages contact records. Vue provides the browser interface, FastAPI provides the API, and PostgreSQL stores the data.

**The code:**
```text
backend/  frontend/  docker-compose.yml
```
**What's happening:** The repository separates backend code, frontend code, and container orchestration.

**Why it matters:** Each part has a clear responsibility and can be developed and tested separately.

## Byte 2: The three layers
**Builds on:** Byte 1.

**In plain terms:** The frontend displays the UI, the backend applies rules and handles requests, and the database persists records.

**The code:**
```text
Browser (Vue) -> FastAPI -> SQLAlchemy -> PostgreSQL
```
**What's happening:** The browser calls the API; the API performs database operations through SQLAlchemy.

**Why it matters:** The browser should not connect directly to PostgreSQL.

## Byte 3: Docker request path
**Builds on:** Byte 2.

**In plain terms:** Nginx serves the built Vue app and proxies API calls to FastAPI.

**The code:**
```text
Browser -> localhost:8080 -> Nginx -> backend:8000 -> db:5432
```
**What's happening:** The frontend calls same-origin `/api/...`; Nginx forwards it inside the Docker network.

**Why it matters:** The database remains behind the backend and is not directly exposed to the browser.

## PUTTING IT TOGETHER
Vue is the user interface, FastAPI is the API boundary, SQLAlchemy handles persistence, and PostgreSQL stores data. Docker Compose runs these pieces together, while Nginx is the browser-facing entry point.

## Check your understanding
1. Why doesn't Vue connect directly to PostgreSQL?
2. What does Nginx do in this setup?
