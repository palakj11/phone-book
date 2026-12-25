# 04 — End-to-End Flow, Setup, and Revision

## Byte 35: Complete list-screen request flow
**Builds on:** Bytes 9, 13–21, and 25–28

**In plain terms:** When the page opens, Vue asks the API for a page of contacts. The controller delegates to the repository, the repository calls the paging stored procedure, and the result travels back as JSON.

**The code:**
```text
Vue App.vue
  -> contacts.js: GET /api/contacts?pageNumber=1&pageSize=10
  -> ContactsController.GetPaged()
  -> IContactRepository.GetPagedAsync()
  -> ContactRepository + dbo.sp_GetContactsPaged
  -> SQL rows + TotalCount
  -> JSON PagedResult<Contact>
  -> Vue renders rows and page controls
```
**What's happening:** Each layer has one job: UI interaction, HTTP handling, persistence coordination, SQL execution, then rendering.

**Why it matters:** This is the main path to trace when the contact list is blank or pagination is incorrect.

## Byte 36: Complete create flow
**Builds on:** Bytes 10, 16–18, 22, 24, and 30

**In plain terms:** The user fills the form and saves. Vue sends a POST request; the API validates it; the repository executes the insert procedure; SQL Server creates an ID; then the API returns the created contact.

**The code:**
```text
ContactForm -> App.vue -> POST /api/contacts
             -> Validate(Contact)
             -> InsertAsync(Contact)
             -> dbo.sp_InsertContact
             -> GetByIdAsync(newId)
             -> HTTP 201 Created + contact JSON
```
**What's happening:** The API catches duplicate-phone exceptions and returns 409. Validation failures return 400. A successful insert returns 201.

**Why it matters:** Following this sequence helps distinguish frontend form issues, API validation issues, and database insert failures.

## Byte 37: Complete update and delete flows
**Builds on:** Bytes 8–11, 16–18, 23–24, and 29–30

**In plain terms:** Updating sends a PUT request with the contact ID and edited values. Deleting sends a DELETE request with the ID. Both operations check whether the target record exists.

**The code:**
```text
PUT    /api/contacts/{id} -> validate -> update procedure -> 200 or 404
DELETE /api/contacts/{id} -> delete procedure            -> 200 or 404
```
**What's happening:** The controller maps a false “affected rows” result to 404. Duplicate phone number on update becomes 409 Conflict.

**Why it matters:** A successful HTTP response means the database operation actually found and changed a record.

## Byte 38: Why page size is capped
**Builds on:** Bytes 9 and 19

**In plain terms:** The API limits page size to a maximum of 100 and makes page numbers at least 1. The repository repeats safe bounds before calling SQL Server.

**The code:**
```csharp
Math.Max(1, pageNumber)
Math.Clamp(pageSize, 1, MaxPageSize)
```
**What's happening:** `Math.Max` prevents invalid low page numbers; `Math.Clamp` keeps page size inside the allowed range.

**Why it matters:** It protects the endpoint from unreasonable requests and keeps pagination behavior predictable even if a client sends unexpected values.

## Byte 39: The difference between UI uniqueness checks and database enforcement
**Builds on:** Bytes 24 and 31

**In plain terms:** The Vue form's “does this number exist?” request is a convenience, not a guarantee. Two users could check the same number at nearly the same time and both see “available.”

**The code:**
```text
UI pre-check -> API exists endpoint
Final insert/update -> SQL Server uniqueness constraint
```
**What's happening:** The database is the final authority. The repository catches the database duplicate-key error and raises `DuplicatePhoneNumberException`, which the controller maps to 409.

**Why it matters:** Never rely only on a frontend check to enforce data integrity.

## Byte 40: Common HTTP outcomes
**Builds on:** Bytes 11, 24, and 35–37

**In plain terms:** Different failures have different meanings, and the UI should display the response message appropriately.

**The code:**
```text
200 OK          operation succeeded
201 Created     new contact created
400 Bad Request invalid input or malformed request
404 Not Found   requested contact/route does not exist
409 Conflict    phone number duplicates an existing record
```
**What's happening:** These are the status codes used/documented by the API. The API helper checks `response.ok` and extracts the JSON message on failure.

**Why it matters:** Status codes make the API predictable for any client, not just this Vue interface.

## Byte 41: Setup sequence from the repository README
**Builds on:** All previous bytes

**In plain terms:** The repository's documented setup order is: create the SQL database/procedures, configure the connection string, build Vue into `wwwroot`, then restore/build/run the .NET project.

**The code:**
```bash
cd client
npm install
npm run build

cd ../PhonebookApp.Api
dotnet restore
dotnet build
dotnet run
```
**What's happening:** The SQL script is executed separately in SQL Server (SSMS or `sqlcmd`). The README gives a Windows SQL Server Express example connection string and a default local app URL.

**Why it matters:** The API needs its database objects and connection configuration, and production hosting needs the compiled Vue files in `wwwroot`.

## Byte 42: Where to debug common problems
**Builds on:** Bytes 1–41

**In plain terms:** Start debugging at the layer that owns the failing behavior, then follow the request across boundaries.

**The code:**
```text
Screen not updating     -> App.vue / component state
Request URL or JSON     -> client/src/api/contacts.js
Wrong status/error      -> ContactsController
Wrong SQL values        -> ContactRepository parameter mapping
Missing/incorrect rows  -> stored procedure / table / constraints
Production blank page   -> wwwroot build and SPA fallback
```
**What's happening:** The application is layered, so each symptom points to a likely place to inspect first.

**Why it matters:** This avoids randomly changing files and makes debugging faster.

## PUTTING IT TOGETHER

The user interacts with the Vue single-page application, whose components collect input and display contacts. The frontend API helper sends HTTP requests to the ASP.NET Core controller. The controller validates the request and delegates persistence through `IContactRepository`; `ContactRepository` uses ADO.NET parameters to execute SQL Server stored procedures. SQL Server performs filtering, pagination, and CRUD operations, then returns rows or operation results. The API turns those results into JSON and HTTP status codes, and Vue updates the screen. In production, ASP.NET Core also serves the built Vue application from `wwwroot`, so the UI and API can share one host.

## Quick self-test

1. Which class handles HTTP routes? **ContactsController.**
2. Which interface separates the controller from SQL access? **IContactRepository.**
3. Does this project use Entity Framework Core? **No; it uses ADO.NET and stored procedures.**
4. Where does database pagination happen? **In `dbo.sp_GetContactsPaged` using `OFFSET` and `FETCH NEXT`.**
5. Which status represents a duplicate phone number? **409 Conflict.**
6. Which folder contains the Vue source? **`client/src/`.**
7. Where are production Vue assets served from? **`PhonebookApp.Api/wwwroot/`.**
