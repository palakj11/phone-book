# Byte 9: The controller coordinates a request

**Builds on:** Bytes 6–8

**In plain terms:** A controller receives a browser request, asks the repository for the required data, and chooses which view or response to return.

**The code:**
```csharp
public ActionResult Index(int page = 1, int pageSize = 10,
                          string searchTerm = null)
{
    var result = repository.GetPaged(page, pageSize, searchTerm);
    return View(result);
}
```

**What's happening:** The page number, page size, and search term are passed to the repository. The repository calls the paged stored procedure. The controller passes the result to the Razor view.

**Why it matters:** Controllers should coordinate application flow, not contain raw SQL or database connection-management code.
