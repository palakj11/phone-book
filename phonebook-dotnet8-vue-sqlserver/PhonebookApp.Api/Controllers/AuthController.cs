using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PhonebookApp.Api.Data;
using PhonebookApp.Api.Models;
using PhonebookApp.Api.Services;

namespace PhonebookApp.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthRepository _authRepository;
    private readonly ITokenService _tokenService;

    public AuthController(IAuthRepository authRepository, ITokenService tokenService)
    {
        _authRepository = authRepository;
        _tokenService = tokenService;
    }

    // POST /api/auth/login
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<IActionResult> Login([FromBody] LoginRequest? request)
    {
        if (request is null)
        {
            return BadRequest(new { message = "Login payload is required." });
        }

        List<ValidationResult> validationErrors = new();
        if (!Validator.TryValidateObject(request, new ValidationContext(request), validationErrors, true))
        {
            return BadRequest(new
            {
                message = "Validation failed.",
                errors = validationErrors.Select(e => e.ErrorMessage ?? "Invalid value.").ToArray()
            });
        }

        User? user = await _authRepository.GetByUsernameAsync(request.Username);
        if (user is null || !TokenService.VerifyPassword(request.Password, user.PasswordHash, user.PasswordSalt))
        {
            return Unauthorized(new { message = "Invalid username or password." });
        }

        AuthResponse response = _tokenService.CreateToken(user);
        return Ok(response);
    }

    // POST /api/auth/register
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> Register([FromBody] RegisterRequest? request)
    {
        if (request is null)
        {
            return BadRequest(new { message = "Registration payload is required." });
        }

        List<ValidationResult> validationErrors = new();
        if (!Validator.TryValidateObject(request, new ValidationContext(request), validationErrors, true))
        {
            return BadRequest(new
            {
                message = "Validation failed.",
                errors = validationErrors.Select(e => e.ErrorMessage ?? "Invalid value.").ToArray()
            });
        }

        string username = request.Username.Trim();
        string displayName = request.DisplayName.Trim();

        User? existing = await _authRepository.GetByUsernameAsync(username);
        if (existing is not null)
        {
            return Conflict(new { message = "That username is already taken." });
        }

        var (hash, salt) = TokenService.HashPassword(request.Password);
        int newId;
        try
        {
            newId = await _authRepository.CreateUserAsync(username, displayName, hash, salt);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }

        User created = new()
        {
            Id = newId,
            Username = username,
            DisplayName = displayName
        };

        AuthResponse response = _tokenService.CreateToken(created);
        return Created(string.Empty, response);
    }

    // GET /api/auth/me  (token validation / session restore)
    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        string username = User.Identity?.Name ?? User.FindFirst("unique_name")?.Value ?? string.Empty;
        string displayName = User.FindFirst("displayName")?.Value ?? username;
        return Ok(new { username, displayName });
    }
}
