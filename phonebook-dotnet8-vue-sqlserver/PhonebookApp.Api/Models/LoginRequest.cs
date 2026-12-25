using System.ComponentModel.DataAnnotations;

namespace PhonebookApp.Api.Models;

public class LoginRequest
{
    [Required(ErrorMessage = "Username is required.")]
    [StringLength(100, ErrorMessage = "Username cannot exceed 100 characters.")]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [StringLength(200, ErrorMessage = "Password cannot exceed 200 characters.")]
    public string Password { get; set; } = string.Empty;
}
