namespace PhonebookApp.Api.Exceptions;

/// <summary>
/// Raised when SQL Server rejects an insert/update due to UQ_Contacts_PhoneNumber.
/// </summary>
public sealed class DuplicatePhoneNumberException : Exception
{
    public DuplicatePhoneNumberException(string phoneNumber)
        : base($"A contact with phone number '{phoneNumber}' already exists.")
    {
        PhoneNumber = phoneNumber;
    }

    public string PhoneNumber { get; }
}
