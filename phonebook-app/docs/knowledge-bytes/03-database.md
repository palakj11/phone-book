# 03 — Database and models

## Byte 1: PostgreSQL
**Builds on:** 01 — Project overview.

**In plain terms:** PostgreSQL stores contacts persistently, even when containers are replaced.

**The code:**
```text
Compose service: db
Image: postgres:18
```
**What's happening:** PostgreSQL runs as its own Compose service with a named data volume.

**Why it matters:** Database data should outlive an individual container.

## Byte 2: SQLAlchemy model
**Builds on:** Byte 1.

**In plain terms:** An ORM maps Python classes to relational database tables.

**The code:**
```text
backend/app/models.py
```
**What's happening:** The README identifies this as the Contact table model, with uniqueness rules for phone number and email.

**Why it matters:** The model centralizes how contact records map to database rows.

## Byte 3: Engine and sessions
**Builds on:** Byte 2.

**In plain terms:** The engine manages database connectivity; a session is used to query and modify data.

**The code:**
```text
backend/app/database.py
```
**What's happening:** This module configures `DATABASE_URL`, the SQLAlchemy engine, and sessions.

**Why it matters:** Routes can obtain database sessions without each route creating its own connection setup.

## Byte 4: Docker networking
**Builds on:** Bytes 1–3.

**In plain terms:** Containers reach the database by service name and internal port.

**The code:**
```text
backend -> db:5432
host -> 127.0.0.1:5434
```
**What's happening:** Port 5434 on the host maps to port 5432 in the database container.

**Why it matters:** Inside a container, `localhost` means that same container, not the database service.

## PUTTING IT TOGETHER
SQLAlchemy models describe records, sessions perform database work, and PostgreSQL persists it. Compose networking lets the backend reach PostgreSQL at `db:5432`; a named volume preserves the database files.

## Check your understanding
1. What is an ORM?
2. Why does the backend use `db:5432` rather than `localhost:5434`?
