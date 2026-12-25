# Phone Book

This repository contains four phonebook projects, each using a different tech stack.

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

### 4. `phonebook-dotnet8-vue-sqlserver/` — .NET 8 + Vue 3 Phonebook
- **Runtime / API:** .NET 8, ASP.NET Core JSON controllers, Kestrel
- **Data access:** ADO.NET (`Microsoft.Data.SqlClient`) + T-SQL stored procedures (no ORM)
- **Database:** SQL Server Express (`PhonebookDb`), DB-level `OFFSET / FETCH NEXT` pagination
- **Frontend:** Vue 3 + Vite SPA (`fetch`, client-side validation, login / create-account screen), built into `wwwroot`
- **Auth:** JWT Bearer (`dbo.Users`, PBKDF2-HMAC-SHA256 password hashing, login + registration)
- **OOP design:** `Contact`, `PagedResult<T>`, `IContactRepository`, `ContactRepository`, `ContactsController`, `IAuthRepository`, `AuthRepository`, `AuthController`, `TokenService`

## Getting started

See each folder's README/docs for setup and run instructions:

- `phonebook-vue-fastapi-postgres/README.md`
- `contact-book-node-express/README.md`
- `phonebook-aspnet-mvc-sqlserver/docs/README.md`
- `phonebook-dotnet8-vue-sqlserver/README.md` and `phonebook-dotnet8-vue-sqlserver/docs/SETUP.md`
