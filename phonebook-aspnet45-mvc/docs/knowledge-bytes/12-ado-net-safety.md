# Byte 12: Safe ADO.NET connection handling

**Builds on:** Byte 8

**In plain terms:** The repository must open database connections carefully and pass values as parameters instead of joining user input into SQL text.

**The code:**
```csharp
using (var connection = new SqlConnection(connectionString))
using (var command = new SqlCommand(
    "sp_GetContactById", connection))
{
    command.CommandType = CommandType.StoredProcedure;
    command.Parameters.Add("@Id", SqlDbType.Int).Value = id;

    connection.Open();
    // Execute command and read the result.
}
```

**What's happening:** `using` ensures disposable database resources are cleaned up even if an exception occurs. The parameter is sent separately from the SQL command, helping prevent SQL injection.

**Why it matters:** Unreleased connections can exhaust database resources. Concatenating user input into SQL can allow malicious input to alter a query.
