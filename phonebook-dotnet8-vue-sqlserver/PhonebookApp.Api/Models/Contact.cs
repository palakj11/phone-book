using System.ComponentModel.DataAnnotations;

namespace PhonebookApp.Api.Models;

/// <summary>
/// Pure domain entity representing one contact row, with backend validation rules
/// declared through DataAnnotations.
/// </summary>
public class Contact
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Name is required.")]
    [StringLength(255, ErrorMessage = "Name cannot exceed 255 characters.")]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Phone number is required.")]
    [StringLength(50, ErrorMessage = "Phone number cannot exceed 50 characters.")]
    [RegularExpression(@"^[+]?[0-9().\-\s]{7,50}$",
        ErrorMessage = "Enter a valid phone number (7-50 characters: digits, spaces, +, -, parentheses, dots).")]
    public string PhoneNumber { get; set; } = string.Empty;

    [EmailAddress(ErrorMessage = "Enter a valid email address.")]
    [StringLength(255, ErrorMessage = "Email cannot exceed 255 characters.")]
    public string? Email { get; set; }

    [StringLength(2000, ErrorMessage = "Address cannot exceed 2000 characters.")]
    public string? Address { get; set; }

    public DateTime CreatedAt { get; set; }
}
