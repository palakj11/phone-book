using PhonebookApp.Api.Models;

namespace PhonebookApp.Api.Data;

/// <summary>
/// Formal persistence contract for CRUD and paged queries.
/// Keeps the HTTP layer decoupled from ADO.NET and easily testable.
/// </summary>
public interface IContactRepository
{
    Task<PagedResult<Contact>> GetPagedAsync(int pageNumber, int pageSize, string? searchTerm);
    Task<Contact?> GetByIdAsync(int id);
    Task<int> InsertAsync(Contact contact);
    Task<bool> UpdateAsync(Contact contact);
    Task<bool> DeleteAsync(int id);
    Task<bool> PhoneNumberExistsAsync(string phoneNumber, int? excludeId = null);
}
