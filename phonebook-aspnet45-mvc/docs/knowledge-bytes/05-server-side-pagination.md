# Byte 5: True server-side pagination

**Builds on:** Bytes 3 and 4

**In plain terms:** Pagination means showing a limited number of contacts at a time. True server-side pagination asks SQL Server for only the rows needed for the requested page.

**The code:**
```sql
SELECT Id, Name, PhoneNumber, Email, Address, CreatedAt
FROM Contacts
ORDER BY Name ASC
OFFSET (@PageNumber - 1) * @PageSize ROWS
FETCH NEXT @PageSize ROWS ONLY;
```

**What's happening:** `OFFSET` skips rows belonging to earlier pages. `FETCH NEXT` returns at most `@PageSize` rows. The query uses a stable ordering by `Name`; in production, adding a unique tie-breaker such as `Id` can make ordering deterministic when names match.

**Why it matters:** The web server does not need to load the entire contact table just to display one page. The procedure must also return the total matching count so the UI can calculate page links.
