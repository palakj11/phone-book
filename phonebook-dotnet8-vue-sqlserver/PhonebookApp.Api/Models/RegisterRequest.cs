using System.ComponentModel.DataAnnotations;

namespace PhonebookApp.Api.Models;

public class RegisterRequest
{
    [Required(ErrorMessage = "Display name is required.")]
    [StringLength(150, ErrorMessage = "Display name cannot exceed 150 characters.")]
    public string DisplayName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Username is required.")]
    [StringLength(100, MinimumLength = 3, ErrorMessage = "Username must be 3-100 characters.")]
    [RegularExpression(@"^[a-zA-Z0-9._-]+$", ErrorMessage = "Username can contain letters, numbers, dot, underscore, and hyphen.")]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [StringLength(200, MinimumLength = 6, ErrorMessage = "Password must be at least 6 characters.")]
    public string Password { get; set; } = string.Empty;
}
