using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PhonebookApp.Api.Data;
using PhonebookApp.Api.Exceptions;
using PhonebookApp.Api.Models;

namespace PhonebookApp.Api.Controllers;

/// <summary>
/// Thin JSON API layer: validates input, delegates persistence to IContactRepository,
/// and maps results to HTTP status codes. Requires JWT login auth.
/// </summary>
[ApiController]
[Route("api/contacts")]
[Authorize]
public sealed class ContactsController : ControllerBase
{
    private const int DefaultPageSize = 10;
    private const int MaxPageSize = 100;

    private readonly IContactRepository _repository;

    public ContactsController(IContactRepository repository) => _repository = repository;

    // GET /api/contacts?pageNumber=1&pageSize=10&searchTerm=
    [HttpGet]
    public async Task<IActionResult> GetPaged(
        [FromQuery] int pageNumber = 1,
        [FromQuery] int pageSize = DefaultPageSize,
        [FromQuery] string? searchTerm = null)
    {
        PagedResult<Contact> result = await _repository.GetPagedAsync(
            Math.Max(1, pageNumber), Math.Clamp(pageSize, 1, MaxPageSize), searchTerm);
        return Ok(result);
    }

    // GET /api/contacts/exists?phoneNumber=...&excludeId=... (optional uniqueness check)
    [HttpGet("exists")]
    public async Task<IActionResult> PhoneNumberExists(
        [FromQuery] string? phoneNumber, [FromQuery] int? excludeId = null)
    {
        if (string.IsNullOrWhiteSpace(phoneNumber))
        {
            return BadRequest(new { message = "The phoneNumber query parameter is required." });
        }

        bool exists = await _repository.PhoneNumberExistsAsync(phoneNumber, excludeId);
        return Ok(new { exists });
    }

    // GET /api/contacts/{id}
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (id <= 0)
        {
            return BadRequest(new { message = "Id must be a positive integer." });
        }

        Contact? contact = await _repository.GetByIdAsync(id);
        return contact is null
            ? NotFound(new { message = $"Contact with Id {id} was not found." })
            : Ok(contact);
    }

    // POST /api/contacts
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Contact? contact)
    {
        if (contact is null)
        {
            return BadRequest(new { message = "Contact payload is required." });
        }

        IActionResult? invalid = Validate(contact);
        if (invalid is not null)
        {
            return invalid;
        }

        try
        {
            int newId = await _repository.InsertAsync(contact);
            Contact? created = await _repository.GetByIdAsync(newId);
            return CreatedAtAction(nameof(GetById), new { id = newId }, created);
        }
        catch (DuplicatePhoneNumberException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    // PUT /api/contacts/{id}
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] Contact? contact)
    {
        if (id <= 0)
        {
            return BadRequest(new { message = "Id must be a positive integer." });
        }

        if (contact is null)
        {
            return BadRequest(new { message = "Contact payload is required." });
        }

        contact.Id = id;
        IActionResult? invalid = Validate(contact);
        if (invalid is not null)
        {
            return invalid;
        }

        try
        {
            bool updated = await _repository.UpdateAsync(contact);
            if (!updated)
            {
                return NotFound(new { message = $"Contact with Id {id} was not found." });
            }

            return Ok(await _repository.GetByIdAsync(id));
        }
        catch (DuplicatePhoneNumberException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    // DELETE /api/contacts/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (id <= 0)
        {
            return BadRequest(new { message = "Id must be a positive integer." });
        }

        bool deleted = await _repository.DeleteAsync(id);
        return deleted
            ? Ok(new { message = "Contact deleted." })
            : NotFound(new { message = $"Contact with Id {id} was not found." });
    }

    private IActionResult? Validate(Contact contact)
    {
        List<ValidationResult> validationErrors = new();
        ValidationContext context = new(contact);

        if (!Validator.TryValidateObject(contact, context, validationErrors, validateAllProperties: true))
        {
            return BadRequest(new
            {
                message = "Validation failed.",
                errors = validationErrors
                    .Select(error => error.ErrorMessage ?? "Invalid value.")
                    .ToArray()
            });
        }

        return null;
    }
}
