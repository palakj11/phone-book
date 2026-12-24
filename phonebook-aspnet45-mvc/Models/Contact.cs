using System;
using System.ComponentModel.DataAnnotations;
using System.Web.Mvc;

namespace PhonebookApp.Models
{
    /// <summary>
    /// Domain entity representing a single phonebook contact.
    /// Validation rules are declared with data annotations so MVC can enforce them
    /// on the server and (with jQuery unobtrusive validation) in the browser.
    /// </summary>
    public class Contact
    {
        public int Id { get; set; }

        [Required(ErrorMessage = "Name is required.")]
        [StringLength(255, ErrorMessage = "Name cannot exceed 255 characters.")]
        [Display(Name = "Full name")]
        public string Name { get; set; }

        [Required(ErrorMessage = "Phone number is required.")]
        [StringLength(50, ErrorMessage = "Phone number cannot exceed 50 characters.")]
        [Phone(ErrorMessage = "Enter a valid phone number.")]
        [Remote("IsPhoneNumberAvailable", "Contacts", AdditionalFields = "Id", HttpMethod = "GET", ErrorMessage = "This phone number is already in use.")]
        [Display(Name = "Phone number")]
        public string PhoneNumber { get; set; }

        [StringLength(255, ErrorMessage = "Email cannot exceed 255 characters.")]
        [EmailAddress(ErrorMessage = "Enter a valid email address.")]
        [Display(Name = "Email address")]
        public string Email { get; set; }

        [Display(Name = "Address")]
        public string Address { get; set; }

        [Display(Name = "Created at")]
        public DateTime CreatedAt { get; set; }
    }
}
