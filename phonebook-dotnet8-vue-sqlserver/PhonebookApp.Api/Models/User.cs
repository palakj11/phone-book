namespace PhonebookApp.Api.Models;

/// <summary>
/// Represents an application user stored in dbo.Users (auth only; passwords are hashed).
/// </summary>
public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string PasswordSalt { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
