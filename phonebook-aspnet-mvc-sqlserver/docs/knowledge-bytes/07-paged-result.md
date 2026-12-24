# Byte 7: PagedResult.cs — carrying page information

**Builds on:** Byte 5

**In plain terms:** Returning a list of contacts is not enough for pagination. The application also needs to know which page is being shown, how many rows fit on a page, and how many matching records exist.

**The code:**
```csharp
public class PagedResult<T>
{
    public IList<T> Items { get; set; }
    public int TotalCount { get; set; }
    public int CurrentPage { get; set; }
    public int PageSize { get; set; }
    public int TotalPages =>
        (int)Math.Ceiling((double)TotalCount / PageSize);
}
```

**What's happening:** `T` makes the container reusable for different item types. For this application, it can contain `Contact` objects. `TotalPages` is calculated from the total count and page size.

**Why it matters:** The view can render page numbers without independently querying the database.
