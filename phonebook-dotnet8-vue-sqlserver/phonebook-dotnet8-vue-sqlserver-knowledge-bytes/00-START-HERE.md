# Phonebook .NET 8 + Vue + SQL Server — Knowledge Bytes

These notes explain the actual `phonebook-dotnet8-vue-sqlserver` source folder from the supplied repository ZIP. They focus only on this version.

## Learning order
1. Read `01-architecture-and-backend.md` for the app structure, startup, API controller, and repository design.
2. Read `02-database-and-data-flow.md` for SQL Server, stored procedures, parameters, pagination, and CRUD persistence.
3. Read `03-vue-frontend.md` for Vue startup, components, API calls, forms, search, and pagination.
4. Read `04-end-to-end-and-gotchas.md` for complete request flows, errors, setup, and interview revision.

Each byte covers one responsibility. Snippets are shortened to the relevant lines; consult the named source file for the complete implementation.

## Stack at a glance
- Backend: .NET 8 / ASP.NET Core JSON controllers.
- Data access: ADO.NET with `Microsoft.Data.SqlClient`.
- Database: SQL Server and T-SQL stored procedures.
- Frontend: Vue 3 single-page application built with Vite.
- Hosting: ASP.NET Core serves the built Vue app from `wwwroot` and exposes `/api/...`.

## Important distinction
This application uses ADO.NET stored procedures, not Entity Framework Core or Dapper. The frontend uses native `fetch` through `client/src/api/contacts.js`.
