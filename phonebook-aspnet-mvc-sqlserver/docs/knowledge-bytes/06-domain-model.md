# Byte 6: Contact.cs — the domain model

**Builds on:** Byte 3

**In plain terms:** A domain model is a C# representation of one real-world item in the application. Here, one `Contact` object represents one row in the Contacts table.

**The code:**
```csharp
public class Contact
{
    public int Id { get; set; }
    public string Name { get; set; }
    public string PhoneNumber { get; set; }
    public string Email { get; set; }
    public string Address { get; set; }
    public DateTime CreatedAt { get; set; }
}
```

**What's happening:** Properties hold the contact's values. The assignment also asks for validation through data annotations, such as `[Required]`, `[StringLength]`, and `[EmailAddress]` where appropriate.

**Why it matters:** A shared model gives the repository, controller, and view a consistent way to represent contact data.
