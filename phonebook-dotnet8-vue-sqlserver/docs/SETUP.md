# Phonebook Application (.NET 8) — Detailed Setup & Documentation

This document covers installation, `appsettings` configuration, SQL Server Express setup, Vue build/dev steps, running the full application, API verification, and troubleshooting.

## 1. Architecture Overview

A single ASP.NET Core 8 process hosts both layers:

```text
Browser (Vue 3 SPA from wwwroot)
   │  same-origin fetch('/api/contacts?...')
   ▼
ASP.NET Core 8 / Kestrel  (Controllers → IContactRepository)
   │  Microsoft.Data.SqlClient, typed SqlParameter, stored procedures only
   ▼
SQL Server Express  (PhonebookDb.dbo.Contacts + 6 stored procedures)
```

- **No ORM:** no Entity Framework Core, Dapper, or micro-ORM.
- **No server-side view engine:** no Razor (`.cshtml`), Blazor, or jQuery.
- **True server-side pagination:** `OFFSET / FETCH NEXT` executes inside SQL Server; only the current page is returned to the web server.
- **OOP layers:** `Models/Contact.cs` (entity + DataAnnotations), `Models/PagedResult.cs` (generic page container), `Data/IContactRepository.cs` (contract), `Data/ContactRepository.cs` (ADO.NET implementation), `Controllers/ContactsController.cs` (thin JSON HTTP layer).

## 2. Prerequisites & Installation

| Tool | Purpose | Verification |
| --- | --- | --- |
| .NET 8 SDK | Build/run the ASP.NET Core API | `dotnet --version` (should be `8.x`) |
| Node.js 18+ and npm | Build/serve the Vue 3 SPA | `node -v`, `npm -v` |
| SQL Server Express | Database engine | Instance name, e.g. `.\SQLEXPRESS` |
| SSMS and/or `sqlcmd` | Run the SQL script | `sqlcmd -?` |
| Editor (VS Code / Visual Studio / Cursor) | Development | any |

On Windows 11, install the [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0), [Node.js LTS](https://nodejs.org/), and [SQL Server Express](https://www.microsoft.com/en-us/sql-server/sql-server-downloads). Enable Mixed Mode or Windows Authentication as preferred; Windows Authentication (`Integrated Security=True`) is used by default in this project.

## 3. SQL Server Express Setup

1. Confirm the instance name (default for SQL Server Express is `.\SQLEXPRESS`; LocalDB is typically `(localdb)\MSSQLLocalDB`).
2. Execute the standalone script from the repo root:
   ```bat
   sqlcmd -S .\SQLEXPRESS -E -i sql\PhonebookDatabase.sql
   ```
   Or open `sql/PhonebookDatabase.sql` in SQL Server Management Studio and click **Execute**.

   The script is idempotent: it creates `PhonebookDb` if missing, creates `dbo.Contacts` with `Id`, `Name`, `PhoneNumber` (unique), `Email`, `Address`, `CreatedAt`, adds supporting indexes, and (re)creates these stored procedures:

   | Stored Procedure | Purpose |
   | --- | --- |
   | `sp_GetContactsPaged` | `@PageNumber`, `@PageSize`, optional `@SearchTerm`, `@TotalCount OUTPUT`; `OFFSET / FETCH NEXT` |
   | `sp_GetContactById` | Fetch a single contact by `@Id` |
   | `sp_InsertContact` | Insert and return new `@NewId OUTPUT` |
   | `sp_UpdateContact` | Update by `@Id`, return `@@ROWCOUNT` as `AffectedRows` |
   | `sp_DeleteContact` | Delete by `@Id`, return `@@ROWCOUNT` as `AffectedRows` |
   | `sp_ContactPhoneNumberExists` | Optional lightweight uniqueness check used by the Vue form |

3. Verify the database:
   ```sql
   USE PhonebookDb;
   SELECT name FROM sys.procedures WHERE name LIKE 'sp_%Contact%';
   SELECT COUNT(*) AS ContactCount FROM dbo.Contacts;
   ```
4. Optional sample rows are included commented out at the bottom of the SQL script.

> Note: This uses the same `PhonebookDb` schema as `phonebook-aspnet-mvc-sqlserver/`, so both generations of the app can share the same database.

## 4. `appsettings.json` Configuration

Two files are used by ASP.NET Core's configuration provider:

- `PhonebookApp.Api/appsettings.json` — base settings for all environments.
- `PhonebookApp.Api/appsettings.Development.json` — overrides when `ASPNETCORE_ENVIRONMENT=Development` (set automatically by `Properties/launchSettings.json`).

Connection string key: `ConnectionStrings:DefaultConnection`, read in `ContactRepository` via:

```csharp
configuration.GetConnectionString("DefaultConnection")
```

Default (Windows auth against SQL Server Express):

```json
"ConnectionStrings": {
  "DefaultConnection": "Data Source=.\\SQLEXPRESS;Initial Catalog=PhonebookDb;Integrated Security=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
}
```

Common alternatives:

- **LocalDB:**
  `Data Source=(localdb)\MSSQLLocalDB;Initial Catalog=PhonebookDb;Integrated Security=True;TrustServerCertificate=True`
- **SQL authentication:**
  `Data Source=.\\SQLEXPRESS;Initial Catalog=PhonebookDb;User ID=sa;Password=YOUR_PASSWORD;TrustServerCertificate=True;MultipleActiveResultSets=True`
- **Custom instance/port:**
  `Data Source=.\SQLEXPRESS,1433;Initial Catalog=PhonebookDb;Integrated Security=True;TrustServerCertificate=True`

`TrustServerCertificate=True` avoids local self-signed certificate errors; remove it in environments with a trusted CA.

## 5. Vue Build & Dev Steps

From `phonebook-dotnet8-vue-sqlserver/client`:

```bat
npm install
npm run build
```

`vite.config.js` targets `../PhonebookApp.Api/wwwroot` with `emptyOutDir: true`, so `npm run build` produces `index.html`, `assets/index-*.js`, and `assets/index-*.css` directly inside the API project's `wwwroot`. Commit those files if you want a ready-to-run checkout, or rebuild them after any frontend change.

For hot-reload development (requires Kestrel running):

```bat
npm run dev
```

Vite listens on `http://localhost:5173` and proxies `/api` to `http://localhost:5117`. `Program.cs` enables CORS for `http://localhost:5173` and `http://127.0.0.1:5173` **only** in the Development environment; production relies on same-origin requests through `wwwroot`.

Frontend structure:

- `src/api/contacts.js` — `fetch` helpers for all REST endpoints and consistent JSON error extraction.
- `src/App.vue` — state for paging, search, loading/error/notice banners, and CRUD coordination.
- `src/components/ContactList.vue` — `v-for` table, empty state, edit/delete actions.
- `src/components/ContactForm.vue` — add/edit form, client-side validation, optional duplicate phone check on blur and before submit.
- `src/components/SearchBox.vue` — search submit/clear.
- `src/components/PaginationControls.vue` — driven by `totalCount`, `currentPage`, `pageSize`, `totalPages`.

## 6. Restore, Build, and Run the Full Application

```bat
cd phonebook-dotnet8-vue-sqlserver\PhonebookApp.Api
dotnet restore
dotnet build
dotnet run
```

`Properties/launchSettings.json` starts Kestrel at **http://localhost:5117**. To override:

```bat
dotnet run --urls http://localhost:5117
```

Open **http://localhost:5117** in the browser. `Program.cs` calls `app.UseStaticFiles()`, maps the API controllers, returns JSON 404 for unknown `/api/**` routes, and uses `app.MapFallbackToFile("index.html")` for SPA routes.

Typical workflow:
1. Add a contact with name, phone, optional email/address → `POST /api/contacts` → `201 Created`, list refreshes.
2. Search by name/phone/email → `GET /api/contacts?searchTerm=...&pageNumber=1&pageSize=10` (page resets to 1).
3. Navigate pages → pagination controls use `totalCount` and `totalPages` from `PagedResult`.
4. Edit an existing contact → `PUT /api/contacts/{id}`; duplicate phone returns `409 Conflict`.
5. Delete a contact → `DELETE /api/contacts/{id}`; if the last row on a page is removed, the UI steps back one page.

## 7. API Contract & Sample Responses

### `GET /api/contacts?pageNumber=1&pageSize=10&searchTerm=`

```json
{
  "items": [
    {
      "id": 1,
      "name": "Ada Lovelace",
      "phoneNumber": "+1-555-0101",
      "email": "ada@example.com",
      "address": "London, UK",
      "createdAt": "2026-12-24T10:30:00"
    }
  ],
  "totalCount": 1,
  "currentPage": 1,
  "pageSize": 10,
  "totalPages": 1
}
```

`pageNumber` is clamped to `>= 1` and `pageSize` to `1..100` in both the controller and `ContactRepository`. `totalPages` is at least 1 so the UI can display "Page 1 of 1" for an empty phonebook.

### Validation & error responses

- `400 Bad Request` (DataAnnotations): `{ "message": "Validation failed.", "errors": ["Name is required."] }`
- `404 Not Found`: `{ "message": "Contact with Id 99 was not found." }`
- `409 Conflict` (unique phone): `{ "message": "A contact with phone number '+1-555-0101' already exists." }`

## 8. Troubleshooting

| Problem | Fix |
| --- | --- |
| `SqlException: A network-related or instance-specific error...` | Verify SQL Server Express is running and the `Data Source` in `appsettings*.json` matches the instance name. |
| `Invalid object name 'dbo.Contacts'` or `Could not find stored procedure 'sp_GetContactsPaged'` | Run `sql/PhonebookDatabase.sql` against the database named in `DefaultConnection`. |
| `Could not load file or assembly Microsoft.Data.SqlClient` | Run `dotnet restore` inside `PhonebookApp.Api`. |
| Browser shows blank page / 404 for `/` | Run `npm run build` in `client/` so `wwwroot/index.html` exists, then restart `dotnet run`. |
| CORS error on `http://localhost:5173` | Ensure `dotnet run` is using the `Development` environment and the API is listening on `http://localhost:5117`. |
| `409 Conflict` on save | Phone number is already taken; the Vue form also checks `/api/contacts/exists` before submitting. |
| ASP.NET Core 8 build fails | Confirm `dotnet --version` reports 8.x; the project targets `net8.0`. |

## 9. Security Notes

- Every stored procedure call uses typed `SqlParameter` objects — no SQL string concatenation, so user input (including `searchTerm`) cannot inject SQL.
- Connections and commands are created with `await using` so pooled connections are always returned promptly.
- `sp_InsertContact` / `sp_UpdateContact` rely on `UQ_Contacts_PhoneNumber`; SQL unique-violation errors (2627/2601) are translated into `DuplicatePhoneNumberException` and surfaced as `409 Conflict`.
