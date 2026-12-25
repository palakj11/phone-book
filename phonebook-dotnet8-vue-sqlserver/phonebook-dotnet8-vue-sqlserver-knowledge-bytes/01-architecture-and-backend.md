# 01 — Architecture and Backend Knowledge Bytes

## Byte 1: What the application is
**Builds on:** None — starting point

**In plain terms:** This is a phonebook application with a Vue screen, a .NET 8 JSON API, and a SQL Server database. Vue handles what the user sees; the API validates requests and coordinates work; SQL Server stores the contacts.

**The code:**
```text
client/                 Vue 3 + Vite source
PhonebookApp.Api/       ASP.NET Core API + production wwwroot
sql/PhonebookDatabase.sql
```
**What's happening:** The README identifies these three main parts and explains that Kestrel serves both the API and built frontend.

**Why it matters:** Knowing the three layers makes it easier to locate a bug: display issues usually belong to Vue, HTTP behavior to the API, and persistence/query issues to SQL Server.

## Byte 2: Application startup and service registration
**Builds on:** Byte 1

**In plain terms:** `Program.cs` configures the web application before it starts accepting requests. It registers controllers and tells ASP.NET Core which repository implementation to create when a controller asks for the repository interface.

**The code:**
```csharp
builder.Services.AddControllers();
builder.Services.AddScoped<IContactRepository, ContactRepository>();
```
**What's happening:** `AddControllers` enables attribute-routed API controllers. `AddScoped` registers one `ContactRepository` instance per HTTP request for dependencies that request `IContactRepository`.

**Why it matters:** The controller can depend on an abstraction rather than constructing SQL code itself. This keeps HTTP handling separate from database access.

## Byte 3: Dependency injection
**Builds on:** Byte 2

**In plain terms:** Dependency injection means the framework supplies a class with the helper objects it needs. Here, ASP.NET Core supplies the repository to `ContactsController`.

**The code:**
```csharp
private readonly IContactRepository _repository;

public ContactsController(IContactRepository repository)
    => _repository = repository;
```
**What's happening:** The constructor receives the interface. The registered mapping from `IContactRepository` to `ContactRepository` tells ASP.NET Core which concrete class to provide.

**Why it matters:** The controller does not need to know how SQL connections or stored procedures work. A different repository implementation could be substituted without rewriting the controller.

## Byte 4: Development-only CORS
**Builds on:** Byte 2

**In plain terms:** During development, Vue's Vite server runs on a different origin (commonly port 5173) from the .NET API. Browsers enforce cross-origin rules, so the API allows the known local development origins.

**The code:**
```csharp
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddCors(options =>
        options.AddPolicy("VueDevCors", policy =>
            policy.WithOrigins("http://localhost:5173",
                              "http://127.0.0.1:5173")
                  .AllowAnyHeader()
                  .AllowAnyMethod()));
}
```
**What's happening:** The policy allows requests from those two development origins and is applied only in Development.

**Why it matters:** Without the policy, browser requests from the separate Vite origin may be blocked. Restricting it to development avoids making this development allowance a production-wide policy.

## Byte 5: Static files and SPA fallback
**Builds on:** Bytes 1–4

**In plain terms:** In production, the built Vue files are placed under the API project's `wwwroot`. ASP.NET Core serves those files and returns `index.html` for frontend routes that are not physical files.

**The code:**
```csharp
app.UseStaticFiles();
app.UseRouting();
app.MapControllers();
app.MapFallback("/api/{**slug}", () =>
    Results.NotFound(new { message = "API endpoint not found." }));
app.MapFallbackToFile("index.html");
```
**What's happening:** Static assets are served first; API routes are mapped to controllers; unknown `/api/...` routes get a JSON 404; other unmatched routes fall back to the Vue app shell.

**Why it matters:** A browser refresh on a client-side Vue route can still load the app. The API-specific fallback prevents a misspelled API URL from accidentally receiving HTML.

## Byte 6: The Contact model
**Builds on:** Byte 1

**In plain terms:** A model represents the shape of a contact as it moves between the API and database. It also carries validation rules so invalid values can be rejected consistently.

**The code:**
```csharp
public sealed class Contact
{
    public int Id { get; set; }

    [Required, StringLength(255)]
    public string Name { get; set; } = string.Empty;

    [Required, StringLength(50)]
    public string PhoneNumber { get; set; } = string.Empty;
}
```
**What's happening:** `Id` identifies a stored record. Data-annotation attributes describe constraints such as required values and maximum lengths. The actual model also includes optional email/address and creation time.

**Why it matters:** The same contact shape is used by controller and repository code. Validation metadata documents and enforces important input constraints.

## Byte 7: Why automatic model validation is suppressed
**Builds on:** Bytes 2 and 6

**In plain terms:** ASP.NET Core can automatically return a standard validation response before the controller runs. This project disables that automatic response so the controller can return its chosen JSON error format.

**The code:**
```csharp
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = true;
});
```
**What's happening:** The automatic model-state invalid filter is suppressed. The controller calls its own `Validate` method and creates a response containing `message` and `errors`.

**Why it matters:** Frontend code can handle validation errors using one predictable response shape rather than multiple formats.

## Byte 8: The API controller's responsibility
**Builds on:** Bytes 3, 6, and 7

**In plain terms:** `ContactsController` is the HTTP boundary for contact operations. It reads route/query/body data, checks it, calls the repository, and converts the result into HTTP responses.

**The code:**
```csharp
[ApiController]
[Route("api/contacts")]
public sealed class ContactsController : ControllerBase
{
    private readonly IContactRepository _repository;
}
```
**What's happening:** The route prefix means the controller's actions live under `/api/contacts`. Individual attributes such as `[HttpGet]`, `[HttpPost]`, and `[HttpPut("{id:int}")]` define the HTTP method and route.

**Why it matters:** Keeping the controller thin prevents database implementation details from spreading into HTTP endpoints.

## Byte 9: List contacts with paging and search
**Builds on:** Byte 8

**In plain terms:** The list endpoint accepts a page number, page size, and optional search text. It clamps the values so a caller cannot request page zero or an unbounded page size.

**The code:**
```csharp
[HttpGet]
public async Task<IActionResult> GetPaged(
    [FromQuery] int pageNumber = 1,
    [FromQuery] int pageSize = DefaultPageSize,
    [FromQuery] string? searchTerm = null)
{
    var result = await _repository.GetPagedAsync(
        Math.Max(1, pageNumber),
        Math.Clamp(pageSize, 1, MaxPageSize),
        searchTerm);
    return Ok(result);
}
```
**What's happening:** Query-string values are passed to the repository. The response is HTTP 200 with a `PagedResult<Contact>` JSON object.

**Why it matters:** Paging limits the amount of data returned per request and gives the frontend the counts needed to draw page controls.

## Byte 10: Create and update validation
**Builds on:** Bytes 6–9

**In plain terms:** Before saving a contact, the API checks that a request body exists and that the contact satisfies its data-annotation rules.

**The code:**
```csharp
private IActionResult? Validate(Contact contact)
{
    List<ValidationResult> errors = new();
    var context = new ValidationContext(contact);

    if (!Validator.TryValidateObject(
        contact, context, errors, validateAllProperties: true))
    {
        return BadRequest(new {
            message = "Validation failed.",
            errors = errors.Select(e => e.ErrorMessage).ToArray()
        });
    }
    return null;
}
```
**What's happening:** The validator evaluates the model attributes. A non-null result means the controller should return the error response immediately; `null` means validation passed.

**Why it matters:** Invalid data is stopped before it reaches SQL Server, and clients receive actionable messages.

## Byte 11: HTTP status codes are part of the API contract
**Builds on:** Bytes 8–10

**In plain terms:** The controller communicates outcomes using standard HTTP status codes rather than making the frontend guess what happened.

**The code:**
```csharp
return Ok(contact);                  // 200
return NotFound(new { message = ... }); // 404
return BadRequest(new { message = ... }); // 400
return Conflict(new { message = ... });  // 409
```
**What's happening:** Successful reads/updates use 200; invalid input uses 400; missing records use 404; duplicate phone numbers use 409. Creation uses `CreatedAtAction` to return 201 and a location for the new record.

**Why it matters:** The frontend can distinguish validation problems, missing records, and duplicate data and show the right message.

## Byte 12: Async request handling
**Builds on:** Bytes 8–11

**In plain terms:** Database operations are awaited asynchronously. The web server can continue serving other work while a database operation is waiting for SQL Server.

**The code:**
```csharp
public async Task<IActionResult> GetById(int id)
{
    Contact? contact = await _repository.GetByIdAsync(id);
    return contact is null ? NotFound(...) : Ok(contact);
}
```
**What's happening:** `Task<IActionResult>` represents work that completes later. `await` resumes the method when the repository operation finishes.

**Why it matters:** Asynchronous I/O improves server scalability under concurrent requests; it does not mean SQL queries execute magically faster.
