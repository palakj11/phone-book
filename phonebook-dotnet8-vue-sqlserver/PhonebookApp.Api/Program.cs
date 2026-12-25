using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using PhonebookApp.Api.Data;
using PhonebookApp.Api.Services;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

// Controllers return JSON only; all UI is served by the Vue SPA.
builder.Services.AddControllers();

// Validation is performed explicitly in controllers so clients always receive
// the same JSON error shape instead of ProblemDetails from the automatic filter.
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = true;
});

// OOP separation: controllers depend on contracts, not ADO.NET.
builder.Services.AddScoped<IContactRepository, ContactRepository>();
builder.Services.AddScoped<IAuthRepository, AuthRepository>();
builder.Services.AddScoped<ITokenService, TokenService>();

// JWT Bearer authentication (login auth for the phonebook).
string jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Jwt:Key is missing from configuration.");
string jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "PhonebookApp";
string jwtAudience = builder.Configuration["Jwt:Audience"] ?? "PhonebookApp.Client";

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.FromMinutes(1)
        };

        // Return JSON (not empty 401/403 bodies) for API clients.
        options.Events = new JwtBearerEvents
        {
            OnChallenge = async context =>
            {
                context.HandleResponse();
                if (context.Response.HasStarted) return;
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsJsonAsync(new { message = "Authentication required. Please log in." });
            },
            OnForbidden = async context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsJsonAsync(new { message = "You do not have access to this resource." });
            }
        };
    });

builder.Services.AddAuthorization();

const string VueDevCorsPolicy = "VueDevCors";
if (builder.Environment.IsDevelopment())
{
    // CORS is enabled only for the separate Vite dev server origin.
    builder.Services.AddCors(options =>
    {
        options.AddPolicy(VueDevCorsPolicy, policy =>
            policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
                  .AllowAnyHeader()
                  .AllowAnyMethod());
    });
}

WebApplication app = builder.Build();

// Serve the production Vue build (and its static assets) from wwwroot.
app.UseStaticFiles();
app.UseRouting();

if (app.Environment.IsDevelopment())
{
    app.UseCors(VueDevCorsPolicy);
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Unknown /api/** routes get a JSON 404 rather than the SPA HTML shell.
app.MapFallback("/api/{**slug}", () =>
    Results.NotFound(new { message = "API endpoint not found." }));

// SPA fallback: client-side routes (e.g. /contacts/5) load index.html.
app.MapFallbackToFile("index.html");

app.Run();
