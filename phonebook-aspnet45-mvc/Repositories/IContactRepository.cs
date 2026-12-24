using PhonebookApp.Models;

namespace PhonebookApp.Repositories
{
    /// <summary>
    /// Contract for contact persistence. Controllers depend on this interface so the
    /// data access implementation can be swapped or unit-tested independently.
    /// </summary>
    public interface IContactRepository
    {
        PagedResult<Contact> GetContactsPaged(int pageNumber, int pageSize, string searchTerm);

        Contact GetContactById(int id);

        /// <summary>
        /// Inserts a contact and returns the generated Id.
        /// </summary>
        int InsertContact(Contact contact);

        void UpdateContact(Contact contact);

        void DeleteContact(int id);

        /// <summary>
        /// Returns true when the phone number is already used by another contact.
        /// </summary>
        bool PhoneNumberExists(string phoneNumber, int? excludeId);
    }
}
