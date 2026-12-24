using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Services;

static void LoadEnvFile(string path)
{
    if (!File.Exists(path)) return;
    foreach (var rawLine in File.ReadAllLines(path))
    {
        var line = rawLine.Trim();
        if (string.IsNullOrEmpty(line) || line.StartsWith('#')) continue;
        var idx = line.IndexOf('=');
        if (idx <= 0) continue;
        var key = line[..idx].Trim();
        var val = line[(idx + 1)..].Trim();
        if ((val.StartsWith('"') && val.EndsWith('"')) || (val.StartsWith('\'') && val.EndsWith('\'')))
        {
            val = val[1..^1];
        }
        if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)))
        {
            Environment.SetEnvironmentVariable(key, val);
        }
    }
}

static string ToNpgsqlConnectionString(string raw)
{
    if (string.IsNullOrWhiteSpace(raw)) return raw;
    if (!raw.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
        !raw.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
    {
        return raw;
    }

    var uri = new Uri(raw);
    var userInfo = uri.UserInfo.Split(':', 2);
    var csb = new NpgsqlConnectionStringBuilder
    {
        Host = uri.Host,
        Port = uri.Port > 0 ? uri.Port : 5432,
        Database = uri.AbsolutePath.TrimStart('/'),
        Username = Uri.UnescapeDataString(userInfo[0]),
        Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty,
        SslMode = SslMode.Require
    };

    var query = uri.Query.TrimStart('?');
    if (!string.IsNullOrWhiteSpace(query))
    {
        foreach (var pair in query.Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var kv = pair.Split('=', 2);
            if (kv.Length != 2) continue;
            var k = kv[0].Trim().ToLowerInvariant();
            var v = Uri.UnescapeDataString(kv[1].Trim());
            if (k == "sslmode" && Enum.TryParse<SslMode>(v, true, out var ssl))
            {
                csb.SslMode = ssl;
            }
        }
    }

    return csb.ConnectionString;
}

var builder = WebApplication.CreateBuilder(args);

LoadEnvFile(Path.Combine(builder.Environment.ContentRootPath, ".env"));
LoadEnvFile(Path.Combine(builder.Environment.ContentRootPath, ".env.local"));

var neonPooledRaw = Environment.GetEnvironmentVariable("DATABASE_URL");
var neonDirectRaw = Environment.GetEnvironmentVariable("DATABASE_URL_UNPOOLED") ?? neonPooledRaw;
var useNeonPostgres = !string.IsNullOrWhiteSpace(neonPooledRaw);

var npgsqlPooledConn = useNeonPostgres ? ToNpgsqlConnectionString(neonPooledRaw!) : null;
var npgsqlDirectConn = useNeonPostgres ? ToNpgsqlConnectionString(neonDirectRaw!) : null;
var fallbackSqliteConn = builder.Configuration.GetConnectionString("DefaultConnection") ?? "Data Source=RealEstatePortfolio.db";

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    if (useNeonPostgres)
    {
        options.UseNpgsql(npgsqlPooledConn!);
    }
    else
    {
        options.UseSqlite(fallbackSqliteConn);
    }
});

builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.Password.RequireDigit = false;
    options.Password.RequiredLength = 6;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireLowercase = false;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.LoginPath = "/login";
    options.AccessDeniedPath = "/login";
    options.ExpireTimeSpan = TimeSpan.FromDays(7);
    options.SlidingExpiration = true;
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.Events.OnRedirectToLogin = ctx =>
    {
        if (ctx.Request.Path.StartsWithSegments("/api"))
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        }
        ctx.Response.Redirect(ctx.RedirectUri);
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = ctx =>
    {
        if (ctx.Request.Path.StartsWithSegments("/api"))
        {
            ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        }
        ctx.Response.Redirect(ctx.RedirectUri);
        return Task.CompletedTask;
    };
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddMemoryCache();
builder.Services.AddControllersWithViews();

// Custom Domain Services
builder.Services.AddScoped<IEmailNotificationService, EmailNotificationService>();
builder.Services.AddScoped<IContentService, ContentService>();
builder.Services.AddScoped<IFileService, FileService>();

var app = builder.Build();

// Seed / Migrate Neon PostgreSQL Database using Direct (Unpooled) Connection for DDL Safety
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var userManager = services.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
        var env = services.GetRequiredService<IWebHostEnvironment>();

        if (useNeonPostgres && !string.IsNullOrWhiteSpace(npgsqlDirectConn))
        {
            var directOptions = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseNpgsql(npgsqlDirectConn)
                .Options;
            using var directContext = new ApplicationDbContext(directOptions);
            await DbInitializer.InitializeAsync(directContext, userManager, roleManager, env);
        }
        else
        {
            var context = services.GetRequiredService<ApplicationDbContext>();
            await DbInitializer.InitializeAsync(context, userManager, roleManager, env);
        }
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred while initializing/seeding the database.");
    }
}

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseRouting();
app.UseCors("ReactFrontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Serve React SPA from wwwroot/index.html for all client-side routes when built
var spaIndexPath = Path.Combine(app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot"), "index.html");
if (File.Exists(spaIndexPath))
{
    app.MapFallbackToFile("index.html");
}
else
{
    app.MapControllerRoute(
        name: "default",
        pattern: "{controller=Home}/{action=Index}/{id?}");
}

app.Run();
