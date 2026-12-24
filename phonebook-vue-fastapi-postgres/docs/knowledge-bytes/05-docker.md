# 05 — Docker Compose

## Byte 1: Image versus container
**Builds on:** 01 — Project overview.

**In plain terms:** An image is a packaged template; a container is a running instance of that image.

**The code:**
```text
backend/Dockerfile
frontend/Dockerfile
docker-compose.yml
```
**What's happening:** Dockerfiles build component images; Compose coordinates the running services.

**Why it matters:** Builds and runtime environments become repeatable.

## Byte 2: Three services
**Builds on:** Byte 1.

**In plain terms:** Compose runs frontend, backend, and database services together.

**The code:**
```yaml
services:
  frontend:
  backend:
  db:
```
**What's happening:** Compose creates containers, networking, ports, volumes, and environment configuration.

**Why it matters:** One configuration describes the full local stack.

## Byte 3: Health checks
**Builds on:** Byte 2.

**In plain terms:** A health check tests whether a service is ready, not just whether its process exists.

**The code:**
```bash
docker compose ps
docker compose logs
```
**What's happening:** The README documents health checks and startup dependencies for the database and backend.

**Why it matters:** The backend should wait until PostgreSQL is ready.

## Byte 4: Persistent volume
**Builds on:** Byte 2.

**In plain terms:** A named volume keeps database files when a container is removed.

**The code:**
```text
phonebook_db_data
```
**What's happening:** Compose mounts this volume into PostgreSQL.

**Why it matters:** `docker compose down` preserves it; `docker compose down -v` deletes it. Avoid `-v` unless you intend to erase database data.

## PUTTING IT TOGETHER
Dockerfiles build images, Compose runs the three services and connects them, health checks coordinate readiness, and the named volume preserves database contents.

## Check your understanding
1. What is the difference between an image and a container?
2. Why should you avoid `docker compose down -v`?
