# Phonebook Application (ASP.NET 4.5 MVC)

A classic monolithic phonebook app built with **ASP.NET 4.5 MVC (C# / Razor)**, **SQL Server Express**, and **ADO.NET + Stored Procedures** (no ORM). It supports contact CRUD with **true database-level pagination** (`OFFSET` / `FETCH NEXT`) and a small jQuery enhancement for inline validation and async row deletion.

## What’s included

- **MVC app** targeting .NET Framework 4.5 (`PhonebookApp.csproj`)
- **OOP layers**: Domain model (`Contact`), paged container (`PagedResult<T>`), repository contract (`IContactRepository`), ADO.NET implementation (`ContactRepository`)
- **Razor views** for list/details/create/edit/delete with server-rendered pagination links
- **SQL script** (`docs/PhonebookDatabase.sql`) creating the DB/table and page-aware stored procedures
- **Knowledge bytes** (`docs/knowledge-bytes/`) with short concept notes for the project
- **VS Code config** (`.vscode/tasks.json`, `.vscode/launch.json`) for MSBuild + IIS Express on Windows

## Project structure

```
PhonebookApp/
├── .vscode/                 # VS Code tasks/launch (MSBuild + IIS Express)
├── App_Start/               # Route, filter, bundle config
├── Content/                 # site.css
├── Controllers/             # HomeController, ContactsController
├── Models/                  # Contact (entity), PagedResult<T>
├── Repositories/            # IContactRepository, ContactRepository (ADO.NET)
├── Scripts/                 # jQuery, validation, site.js
├── Views/                   # Razor views (Contacts CRUD + layout)
├── docs/
│   ├── PhonebookDatabase.sql
│   └── README.md
├── Global.asax / Global.asax.cs
├── Web.config
├── packages.config
└── PhonebookApp.csproj
```

## Prerequisites (Windows 11)

1. **.NET Framework 4.5+ developer targeting pack / runtime** (4.5 is included with modern Windows; the build uses the .NET Framework MSBuild that ships with Windows).
2. **SQL Server Express** (or LocalDB) — e.g. SQL Server 2019/2022 Express.
   - Default instance name used in this project: `.\SQLEXPRESS`
3. **Visual Studio Code** (editor).
4. **IIS Express** (installed with Visual Studio, or via the standalone IIS Express installer).
5. **NuGet CLI** (`nuget.exe`) on your PATH (to restore `packages.config` packages).
6. (Optional) **SSMS** or `sqlcmd` to run the SQL script.

> Note: This is a .NET Framework 4.5 / `System.Web` MVC app. It builds and runs on **Windows** with MSBuild/IIS Express (not `dotnet run`).

## 1) Database setup (SQL Server Express)

1. Open **SQL Server Management Studio** (or a `sqlcmd` prompt) and connect to your instance (e.g. `.\SQLEXPRESS`).
2. Run the script:

   - SSMS: open `docs/PhonebookDatabase.sql` and press **Execute**.
   - sqlcmd:
     ```bat
     sqlcmd -S .\SQLEXPRESS -E -i docs\PhonebookDatabase.sql
     ```

The script creates:
- database `PhonebookDb` (if missing)
- table `dbo.Contacts` (Id identity PK, Name, unique PhoneNumber, Email, Address, CreatedAt default GETDATE)
- stored procedures: `sp_GetContactsPaged`, `sp_GetContactById`, `sp_InsertContact`, `sp_UpdateContact`, `sp_DeleteContact`

### Pagination (how it works)
`sp_GetContactsPaged` accepts `@PageNumber`, `@PageSize`, and optional `@SearchTerm`. It returns only the requested slice:

```sql
SELECT Id, Name, PhoneNumber, Email, Address, CreatedAt
FROM FilteredContacts
ORDER BY Name ASC, Id ASC
OFFSET (@PageNumber - 1) * @PageSize ROWS
FETCH NEXT @PageSize ROWS ONLY;
```

It also returns `@TotalCount` (OUTPUT + result set) so the UI can render page links without loading all rows into memory.

## 2) Configure the connection string (`Web.config`)

Edit `Web.config` → `<connectionStrings>` to match your SQL Server instance:

```xml
<add name="PhonebookDb"
     connectionString="Data Source=.\SQLEXPRESS;Initial Catalog=PhonebookDb;Integrated Security=True;MultipleActiveResultSets=True"
     providerName="System.Data.SqlClient" />
```

Common variants:
- LocalDB: `Data Source=(localdb)\MSSQLLocalDB;Initial Catalog=PhonebookDb;Integrated Security=True;MultipleActiveResultSets=True`
- SQL auth: `Data Source=.\SQLEXPRESS;Initial Catalog=PhonebookDb;User ID=sa;Password=YOUR_PASSWORD;MultipleActiveResultSets=True`

App setting:
- `DefaultPageSize` (in `<appSettings>`) controls the default page size (default `10`, capped at `100`).

## 3) Restore, build, and run (VS Code / command line)

Open the `PhonebookApp` folder in VS Code.

### Option A — VS Code tasks
1. **Terminal → Run Task… → `nuget-restore`** (restores packages into `packages/`).
2. **Terminal → Run Task… → `build`** (runs MSBuild).  
   - Default build task is configured as `build`.
3. **Terminal → Run Task… → `build-and-run-iisexpress`**  
   - Builds, then starts IIS Express serving the workspace at `http://localhost:51123/`.
4. Open the URL in a browser. Stop with task `stop-iisexpress` (or Ctrl+C in the terminal).

> If your MSBuild/IIS Express paths differ, update them in `.vscode/tasks.json`:
> - MSBuild: `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\MSBuild.exe` (or VS MSBuild)
> - IIS Express: `C:\Program Files\IIS Express\iisexpress.exe`

### Option B — command line (Developer/Windows terminal)

```bat
nuget restore PhonebookApp.csproj -PackagesDirectory packages
C:\Windows\Microsoft.NET\Framework64\v4.0.30319\MSBuild.exe PhonebookApp.csproj /t:Build /p:Configuration=Debug
"C:\Program Files\IIS Express\iisexpress.exe" /path:%CD% /port:51123
```

Then browse to `http://localhost:51123/`.

## Using the app

- **List / search / paginate**: `/Contacts` (home redirects here). Search filters by name, phone, or email; paging uses server-side links.
- **Create**: “+ Add contact” (validates required fields; phone must be unique).
- **Details / Edit / Delete**: actions per row. Delete confirms, then removes the row via an async jQuery POST (falls back to normal form POST).

## Architecture notes (OOP / ADO.NET)

- `Models/Contact.cs` — domain entity + DataAnnotations validation.
- `Models/PagedResult.cs` — page items + `TotalCount/CurrentPage/PageSize/TotalPages` metadata.
- `Repositories/IContactRepository.cs` — persistence contract (decouples controller from data access).
- `Repositories/ContactRepository.cs` — ADO.NET (`SqlConnection`/`SqlCommand`/`SqlParameter`/`SqlDataReader`) calling stored procedures; connections are wrapped in `using` blocks and all inputs are parameterized (no string-concatenated SQL values).
- `Controllers/ContactsController.cs` — thin MVC controller; handles validation, friendly unique-phone errors, and JSON delete responses for AJAX.

## Troubleshooting

- **“Could not load file or assembly System.Web.Mvc / …”**: run `nuget-restore` (packages must exist in `packages/`).
- **SQL connection/login errors**: verify instance name in `Web.config`, that SQL Server Express is running, and that your Windows user can access `PhonebookDb`.
- **MSBuild not found**: use the full path shown above, or a Visual Studio Developer Command Prompt.
- **Port in use**: change `/port:51123` in the task/command and the launch URL.
- **Unique phone error**: the DB enforces `UQ_Contacts_PhoneNumber`; the app also checks via `PhoneNumberExists` for a friendly message. Use a different phone number. 
