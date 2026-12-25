# Phonebook Application (.NET 8 · ASP.NET Core · ADO.NET · Vue 3)

A clean monolithic phonebook: classic CRUD plus true database-level pagination, built on **.NET 8 / ASP.NET Core JSON controllers**, **SQL Server Express**, **ADO.NET (`Microsoft.Data.SqlClient`) + T-SQL Stored Procedures (no ORM)**, and a **Vue 3 + Vite SPA** (no Razor, Blazor, or jQuery). One `dotnet run` serves both the API and the built SPA from Kestrel.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Runtime / API | .NET 8 (`net8.0`), ASP.NET Core Web API controllers returning JSON, JWT Bearer auth, Kestrel |
| Database | SQL Server Express (`PhonebookDb`) |
| Data access | ADO.NET (`Microsoft.Data.SqlClient`) + stored procedures with `OFFSET / FETCH NEXT` — no EF Core / Dapper |
| OOP design | `Contact`, `PagedResult<T>`, `IContactRepository`, `ContactRepository`, `ContactsController` |
| UI | Vue 3 + Vite SPA (`client/`), native `fetch`, client-side validation, login screen |
| Hosting | `wwwroot` static files + SPA fallback to `index.html` in `Program.cs` |

## Folder Layout

```text
phonebook-dotnet8-vue-sqlserver/
├── PhonebookApp.Api/
│   ├── PhonebookApp.Api.csproj       # SDK-style project, TargetFramework net8.0
│   ├── Program.cs                    # DI, static files, dev-only CORS, SPA fallback
│   ├── appsettings.json              # ConnectionStrings:DefaultConnection
│   ├── appsettings.Development.json  # Development overrides
│   ├── Properties/launchSettings.json
│   ├── Models/
│   │   ├── Contact.cs                # Domain entity + DataAnnotations validation
│   │   └── PagedResult.cs            # Generic page + TotalCount/TotalPages container
│   ├── Data/
│   │   ├── IContactRepository.cs     # Persistence contract
│   │   └── ContactRepository.cs      # ADO.NET + stored procedures
│   ├── Exceptions/DuplicatePhoneNumberException.cs
│   ├── Controllers/ContactsController.cs
│   └── wwwroot/                      # Production Vue build (served by Kestrel)
├── client/                           # Vue 3 + Vite source
│   ├── src/App.vue
│   ├── src/api/contacts.js
│   └── src/components/               # ContactList, ContactForm, SearchBox, PaginationControls
├── sql/PhonebookDatabase.sql         # Table + 6 execution-ready stored procedures
├── docs/SETUP.md                     # Detailed installation and run guide
└── README.md
```

## Quick Start (Windows 11 + SQL Server Express)

Prerequisites: **.NET 8 SDK**, **Node.js 18+ / npm**, **SQL Server Express** (e.g. `.\SQLEXPRESS`), and **SSMS** or `sqlcmd`.

1. **Create the database and stored procedures**
   ```bat
   sqlcmd -S .\SQLEXPRESS -E -i sql\PhonebookDatabase.sql
   ```
   Or open `sql/PhonebookDatabase.sql` in SSMS and press **Execute**. This also creates `dbo.Users` and seeds the default login (`admin` / `Admin@123`).

2. **Configure the connection string and JWT settings** in `PhonebookApp.Api/appsettings.json` (and `appsettings.Development.json` if using Development), e.g.:
   ```json
   "ConnectionStrings": {
     "DefaultConnection": "Data Source=.\\SQLEXPRESS;Initial Catalog=PhonebookDb;Integrated Security=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
   },
   "Jwt": {
     "Key": "PhonebookApp-Dev-Only-ChangeMe-Use-Long-Random-Secret-32+",
     "Issuer": "PhonebookApp",
     "Audience": "PhonebookApp.Client",
     "ExpiryMinutes": 480
   }
   ```

3. **Build the Vue SPA into `wwwroot`**
   ```bat
   cd client
   npm install
   npm run build
   ```
   `vite.config.js` writes the production bundle to `../PhonebookApp.Api/wwwroot`.

4. **Build and run the .NET 8 API**
   ```bat
   cd ..\PhonebookApp.Api
   dotnet restore
   dotnet build
   dotnet run
   ```
   Open **http://localhost:5117** — Kestrel serves the Vue SPA and the JSON API from the same origin. Sign in with `admin` / `Admin@123` or click **Create account** to register a new user.

### Development with Vite hot reload (optional)

Run Kestrel first (`dotnet run`), then in another terminal:
```bat
cd client
npm install
npm run dev
```
Open **http://localhost:5173**. Vite proxies `/api` to `http://localhost:5117`, and CORS is enabled for that dev origin only in the Development environment.

## REST API

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | No | Login with username/password, returns JWT token |
| `POST` | `/api/auth/register` | No | Create account (returns JWT token) |
| `GET` | `/api/auth/me` | Bearer | Validate token / restore session |
| `GET` | `/api/contacts?pageNumber=1&pageSize=10&searchTerm=` | Bearer | Paginated, searchable contacts (`PagedResult` JSON) |
| `GET` | `/api/contacts/exists?phoneNumber=...&excludeId=` | Bearer | Optional unique-phone check used by the form |
| `GET` | `/api/contacts/{id}` | Bearer | Get one contact |
| `POST` | `/api/contacts` | Create (Bearer) | Create contact (returns `201 Created`) |
| `PUT` | `/api/contacts/{id}` | Bearer | Update contact |
| `DELETE` | `/api/contacts/{id}` | Bearer | Delete contact |

Default demo login (seeded by `sql/PhonebookDatabase.sql`): **`admin` / `Admin@123`** (change `Jwt:Key` and the password for real use).

Validation errors return `400` with `{ "message": "Validation failed.", "errors": [...] }`; duplicate phone numbers return `409 Conflict`.

## Database-Level Pagination

`dbo.sp_GetContactsPaged` takes `@PageNumber`, `@PageSize`, and optional `@SearchTerm`, orders by `Name ASC, Id ASC`, and uses `OFFSET (@PageNumber - 1) * @PageSize ROWS FETCH NEXT @PageSize ROWS ONLY`. Only the rows for the current page leave SQL Server; `@TotalCount` is returned as an `OUTPUT` parameter so Vue can render pagination links from `totalCount`, `currentPage`, `pageSize`, and `totalPages`.

See [docs/SETUP.md](docs/SETUP.md) for full installation, configuration, SQL Server Express setup, troubleshooting, and verification steps.
