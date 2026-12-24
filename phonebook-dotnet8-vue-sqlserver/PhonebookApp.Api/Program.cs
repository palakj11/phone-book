using PhonebookApp.Api.Data;
using Microsoft.AspNetCore.Mvc;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

// Controllers return JSON only; all UI is served by the Vue SPA.
builder.Services.AddControllers();

// Validation is performed explicitly in the controller so clients always receive
// the same JSON error shape instead of ProblemDetails from the automatic filter.
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.SuppressModelStateInvalidFilter = true;
});

// OOP separation: the controller depends on the repository contract, not ADO.NET.
builder.Services.AddScoped<IContactRepository, ContactRepository>();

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

if (builder.Environment.IsDevelopment())
{
    app.UseCors(VueDevCorsPolicy);
}

app.MapControllers();

// Unknown /api/** routes get a JSON 404 rather than the SPA HTML shell.
app.MapFallback("/api/{**slug}", () =>
    Results.NotFound(new { message = "API endpoint not found." }));

// SPA fallback: client-side routes (e.g. /contacts/5) load index.html.
app.MapFallbackToFile("index.html");

app.Run();
