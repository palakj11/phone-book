# Byte 10: Razor views and jQuery

**Builds on:** Byte 9

**In plain terms:** The Razor view turns the model supplied by the controller into HTML. jQuery can enhance the page with client-side interactions.

**The code:**
```cshtml
@if (Model.Contacts == null || !Model.Contacts.Any())
{
    <p>No contacts found.</p>
}
else
{
    foreach (var contact in Model.Contacts)
    {
        <p>@contact.Name — @contact.PhoneNumber</p>
    }
}
```

**What's happening:** Razor evaluates the condition on the server. If there are contacts, it loops through them and renders their names and phone numbers. The assignment also asks for server-rendered pagination links and jQuery for UI actions, unobtrusive validation, and asynchronous actions such as deleting a row.

**Why it matters:** The view is responsible for presentation. It should display the data and page state it receives rather than fetching database records itself.
