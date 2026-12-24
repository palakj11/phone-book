# Phone Book

This repository contains three phonebook projects, each using a different tech stack.

## Projects

### 1. `phonebook-vue-fastapi-postgres/` — Full-stack Phonebook
- **Frontend:** Vue 3, Vite, Axios, Vue Router
- **Backend:** Python 3, FastAPI, Uvicorn, SQLAlchemy, Pydantic
- **Database:** PostgreSQL
- **Auth:** JWT (bcrypt password hashing)
- **DevOps/Tooling:** Docker Compose, nginx (frontend container), GitHub Actions CI, Cloudflare Quick Tunnel notes
- **Tests:** Pytest (backend), Vitest + Vue Test Utils (frontend)

### 2. `contact-book-node-express/` — Simple Contact Book
- **Frontend:** Vanilla HTML, CSS, JavaScript
- **Backend:** Node.js, Express
- **Storage:** In-memory (no database; data resets on restart)
- **Auth:** Simple session-token login (stored in localStorage)

### 3. `phonebook-aspnet-mvc-sqlserver/` — ASP.NET MVC Phonebook
- **Framework:** ASP.NET 4.5 MVC (.NET Framework, C#, Razor views)
- **Data access:** ADO.NET with stored procedures (no ORM)
- **Database:** SQL Server Express (`PhonebookDb`)
- **Frontend:** Razor views, Bootstrap-style CSS, jQuery (validation + async delete)
- **Notable:** True DB-level pagination using `OFFSET` / `FETCH NEXT`

## Getting started

See each folder's README/docs for setup and run instructions:

- `phonebook-vue-fastapi-postgres/README.md`
- `contact-book-node-express/README.md`
- `phonebook-aspnet-mvc-sqlserver/docs/README.md`
