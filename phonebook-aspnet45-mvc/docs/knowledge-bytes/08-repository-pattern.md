# Byte 8: IContactRepository and ContactRepository

**Builds on:** Bytes 6 and 7

**In plain terms:** A repository is the part of the application responsible for reading and writing data. An interface describes what operations are available; a concrete class implements them.

**The code:**
```csharp
public interface IContactRepository
{
    PagedResult<Contact> GetPaged(int pageNumber, int pageSize,
                                  string searchTerm);
    Contact GetById(int id);
    int Insert(Contact contact);
    void Update(Contact contact);
    void Delete(int id);
}
```

**What's happening:** `IContactRepository` is the contract. `ContactRepository` implements that contract using ADO.NET objects such as `SqlConnection`, `SqlCommand`, `SqlParameter`, and `SqlDataReader`. It calls the stored procedures and maps returned columns into `Contact` objects.

**Why it matters:** The controller depends on an abstraction rather than SQL details. This reduces coupling and makes the application easier to test and change.
