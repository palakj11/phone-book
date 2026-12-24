# 02 — Backend request lifecycle

## Byte 1: FastAPI entry point
**Builds on:** 01 — Project overview.

**In plain terms:** FastAPI receives HTTP requests and routes them to Python endpoint functions.

**The code:**
```text
backend/app/main.py
backend/app/routes/contacts.py
```
**What's happening:** The repository README identifies `main.py` as app setup and `routes/contacts.py` as the contacts API module.

**Why it matters:** Keeping routes separate makes the app easier to navigate and maintain.

## Byte 2: Pydantic schemas
**Builds on:** Byte 1.

**In plain terms:** Pydantic schemas define and validate the shape of API data.

**The code:**
```text
backend/app/schemas.py
```
**What's happening:** The README identifies this file as the location for request validation and response models. Exact validators must be checked in the current source.

**Why it matters:** Invalid input can be rejected before it reaches database logic.

## Byte 3: CRUD operations
**Builds on:** Bytes 1–2.

**In plain terms:** CRUD means Create, Read, Update, and Delete — the core operations for contacts.

**The code:**
```text
backend/app/crud.py
```
**What's happening:** The README identifies this module as the location for database operations and duplicate detection.

**Why it matters:** Persistence logic stays separate from HTTP routing.

## PUTTING IT TOGETHER
A request enters through FastAPI, reaches a route, is validated with schemas, and delegates database work to CRUD functions and SQLAlchemy.

## Check your understanding
1. What does CRUD stand for?
2. Why separate schemas from database models?
