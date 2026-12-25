# 02 — Database and Data Access Knowledge Bytes

## Byte 13: The repository pattern
**Builds on:** Byte 3

**In plain terms:** A repository is the part of the application responsible for loading and saving data. The controller talks to `IContactRepository`, while `ContactRepository` contains the actual SQL Server code.

**The code:**
```csharp
public interface IContactRepository
{
    Task<PagedResult<Contact>> GetPagedAsync(
        int pageNumber, int pageSize, string? searchTerm);
    Task<Contact?> GetByIdAsync(int id);
    Task<int> InsertAsync(Contact contact);
}
```
**What's happening:** The interface lists the operations the controller is allowed to request. The concrete class implements those operations using ADO.NET.

**Why it matters:** This separates business/API decisions from persistence mechanics and makes testing or replacing the data layer easier.

## Byte 14: ADO.NET and SqlConnection
**Builds on:** Byte 13

**In plain terms:** ADO.NET is the .NET data-access technology used here. `SqlConnection` opens a connection to SQL Server, and `SqlCommand` represents a SQL statement or stored-procedure call.

**The code:**
```csharp
await using SqlConnection connection = new(_connectionString);
await using SqlCommand command =
    CreateProcedureCommand("dbo.sp_GetContactById", connection);
await connection.OpenAsync();
```
**What's happening:** The repository creates a connection and a command, opens the connection asynchronously, and later executes the command. `await using` disposes resources even when an exception occurs.

**Why it matters:** Connections and commands consume resources. Correct disposal prevents leaks and returns connections to the connection pool.

## Byte 15: Connection string configuration
**Builds on:** Byte 14

**In plain terms:** The connection string tells the API which SQL Server instance and database to connect to, and how to authenticate.

**The code:**
```csharp
_connectionString =
    configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "Connection string 'DefaultConnection' is missing...");
```
**What's happening:** The repository reads `ConnectionStrings:DefaultConnection` from app configuration. The app fails clearly during construction if the setting is absent.

**Why it matters:** The database location is configuration, not hard-coded into every query. Keep credentials and environment-specific values out of source control.

## Byte 16: Stored procedures instead of inline SQL
**Builds on:** Bytes 13–15

**In plain terms:** A stored procedure is a named SQL program stored in the database. This project calls procedures such as `dbo.sp_GetContactById` and `dbo.sp_InsertContact` rather than building SQL strings in C#.

**The code:**
```csharp
await using SqlCommand command =
    CreateProcedureCommand("dbo.sp_GetContactById", connection);
AddParameter(command, "@Id", SqlDbType.Int, id);
```
**What's happening:** The helper configures the command as a stored-procedure call, and the ID is supplied as a typed parameter.

**Why it matters:** SQL logic is centralized in the database, and parameters keep user values separate from executable SQL text.

## Byte 17: Parameterized queries protect input handling
**Builds on:** Byte 16

**In plain terms:** A parameter sends a value separately from the SQL procedure name and code. It is not pasted into a SQL command string.

**The code:**
```csharp
AddParameter(command, "@Name",
    SqlDbType.NVarChar, contact.Name.Trim(), 255);
AddParameter(command, "@PhoneNumber",
    SqlDbType.NVarChar, contact.PhoneNumber.Trim(), 50);
```
**What's happening:** The repository specifies the parameter name, SQL type, value, and (where relevant) length. The database receives data as data.

**Why it matters:** This avoids unsafe string concatenation and helps SQL Server interpret values using the intended data types.

## Byte 18: Mapping database rows to Contact objects
**Builds on:** Bytes 6 and 14

**In plain terms:** SQL Server returns rows and columns. The repository converts each row into a C# `Contact` object so the rest of the application does not need to work with raw database readers.

**The code:**
```csharp
while (await reader.ReadAsync())
{
    items.Add(MapContact(reader));
}
```
**What's happening:** `SqlDataReader` advances one row at a time. `MapContact` reads the columns and constructs the corresponding model.

**Why it matters:** Mapping creates a consistent boundary between database representation and application objects.

## Byte 19: Database-level pagination
**Builds on:** Bytes 9, 16, and 18

**In plain terms:** The database returns only the requested slice of contacts, rather than sending every matching row to the API and making C# discard most of them.

**The code:**
```sql
ORDER BY c.Name ASC, c.Id ASC
OFFSET @Offset ROWS
FETCH NEXT @PageSize ROWS ONLY;
```
**What's happening:** SQL Server sorts records, skips the rows before the requested page, and returns at most `@PageSize` rows. The second sort key (`Id`) makes ordering stable when names match.

**Why it matters:** This reduces the number of rows transferred for large lists and keeps page navigation consistent.

## Byte 20: TotalCount output parameter
**Builds on:** Byte 19

**In plain terms:** The UI needs to know how many records match the current search, not just how many were returned on this page. The stored procedure calculates that count separately.

**The code:**
```sql
SELECT @TotalCount = COUNT(1)
FROM dbo.Contacts AS c
WHERE @Search IS NULL
   OR c.Name LIKE @Search
   OR c.PhoneNumber LIKE @Search
   OR c.Email LIKE @Search;
```
**What's happening:** The same filter is applied to the count query. In C#, an output parameter is read after the data reader has completed.

**Why it matters:** The frontend can calculate the number of pages and decide whether Next/Previous controls should be enabled.

## Byte 21: Search is performed in SQL Server
**Builds on:** Bytes 19–20

**In plain terms:** The search term is passed to the database procedure. SQL Server checks fields such as name, phone number, and email and returns matching records.

**The code:**
```sql
WHERE @Search IS NULL
   OR c.Name LIKE @Search
   OR c.PhoneNumber LIKE @Search
   OR c.Email LIKE @Search
```
**What's happening:** The procedure uses a search pattern (with wildcard characters prepared in the SQL procedure) and applies it to multiple columns.

**Why it matters:** Filtering happens before pagination, so page counts and displayed results refer to the same filtered set.

## Byte 22: Insert and generated identity
**Builds on:** Bytes 16–18

**In plain terms:** When a new contact is inserted, SQL Server generates its ID. The procedure returns that ID through an output parameter.

**The code:**
```sql
INSERT INTO dbo.Contacts (Name, PhoneNumber, Email, Address, CreatedAt)
VALUES (..., GETDATE());

SET @NewId = CAST(SCOPE_IDENTITY() AS INT);
```
**What's happening:** `SCOPE_IDENTITY()` reads the identity generated by this insert in the current scope. The API then fetches the created row and responds with 201.

**Why it matters:** The client receives the authoritative database ID and the full saved contact.

## Byte 23: Update and delete affected-row checks
**Builds on:** Bytes 16–18

**In plain terms:** An update or delete may target an ID that does not exist. The procedures return how many rows were affected so the repository can report success or failure.

**The code:**
```sql
UPDATE dbo.Contacts
SET Name = ...
WHERE Id = @Id;

SELECT @@ROWCOUNT AS AffectedRows;
```
**What's happening:** `@@ROWCOUNT` reports how many rows the immediately preceding statement changed. The delete procedure uses the same idea.

**Why it matters:** The API can return 404 when no record matched the requested ID instead of claiming the operation succeeded.

## Byte 24: Unique phone number and duplicate handling
**Builds on:** Bytes 10, 16, and 22

**In plain terms:** The application checks whether a phone number already belongs to another contact. A duplicate is represented by a dedicated exception and converted by the controller into HTTP 409 Conflict.

**The code:**
```csharp
catch (DuplicatePhoneNumberException ex)
{
    return Conflict(new { message = ex.Message });
}
```
**What's happening:** The repository translates the SQL Server duplicate-key condition into the application-specific exception. The controller translates that exception into an HTTP response.

**Why it matters:** Database constraints remain the final protection against duplicates, even if two requests race past a preliminary UI check.
