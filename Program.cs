using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using QuestPDF.Infrastructure;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Services;
using System.IO.Compression;

QuestPDF.Settings.License = LicenseType.Community;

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

static bool IsPostgresConnectionString(string? raw) =>
    !string.IsNullOrWhiteSpace(raw) &&
    (raw.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) ||
     raw.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase) ||
     raw.Contains("Host=", StringComparison.OrdinalIgnoreCase));

static bool IsSqlServerConnectionString(string? raw) =>
    !string.IsNullOrWhiteSpace(raw) &&
    !IsPostgresConnectionString(raw) &&
    (raw.Contains("Server=", StringComparison.OrdinalIgnoreCase) ||
     raw.Contains("Initial Catalog=", StringComparison.OrdinalIgnoreCase) ||
     raw.Contains("MultipleActiveResultSets=", StringComparison.OrdinalIgnoreCase) ||
     raw.Contains("Trusted_Connection=", StringComparison.OrdinalIgnoreCase) ||
     raw.Contains("Integrated Security=", StringComparison.OrdinalIgnoreCase));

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
        SslMode = uri.Host.Contains("neon.tech", StringComparison.OrdinalIgnoreCase)
            ? SslMode.Require
            : SslMode.Prefer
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

if (!builder.Environment.IsEnvironment("Testing"))
{
    LoadEnvFile(Path.Combine(builder.Environment.ContentRootPath, ".env"));
    LoadEnvFile(Path.Combine(builder.Environment.ContentRootPath, ".env.local"));
}

var isTestingEnv = builder.Environment.IsEnvironment("Testing");
var configConn = builder.Configuration.GetConnectionString("DefaultConnection");
var envDbRaw = Environment.GetEnvironmentVariable("DATABASE_URL");
var effectivePgRaw = !isTestingEnv
    ? (IsPostgresConnectionString(envDbRaw) ? envDbRaw : (IsPostgresConnectionString(configConn) ? configConn : null))
    : null;
var envDirectRaw = Environment.GetEnvironmentVariable("DATABASE_URL_UNPOOLED") ?? effectivePgRaw;
var usePostgres = !isTestingEnv && !string.IsNullOrWhiteSpace(effectivePgRaw);

var npgsqlPooledConn = usePostgres ? ToNpgsqlConnectionString(effectivePgRaw!) : null;
var npgsqlDirectConn = usePostgres ? ToNpgsqlConnectionString(envDirectRaw!) : null;

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
});

builder.Services.AddDbContext<ApplicationDbContext>((sp, options) =>
{
    var cfg = sp.GetRequiredService<IConfiguration>();
    var latestConn = cfg.GetConnectionString("DefaultConnection");
    var connCandidate = !string.IsNullOrWhiteSpace(envDbRaw) ? envDbRaw : latestConn;
    if (!isTestingEnv && IsPostgresConnectionString(connCandidate))
    {
        var pg = npgsqlPooledConn ?? ToNpgsqlConnectionString(connCandidate!);
        options.UseNpgsql(pg);
    }
    else if (!isTestingEnv && IsSqlServerConnectionString(connCandidate))
    {
        options.UseSqlServer(connCandidate!);
    }
    else
    {
        var fallbackSqliteConn = latestConn ?? "Data Source=RealEstatePortfolio.db";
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
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.AllowedForNewUsers = true;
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
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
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
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
    options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(new[]
    {
        "application/json",
        "application/javascript",
        "text/css",
        "image/svg+xml"
    });
});
builder.Services.Configure<BrotliCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);
builder.Services.Configure<GzipCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);
builder.Services.AddControllersWithViews();

// Custom Domain Services
builder.Services.AddScoped<IEmailNotificationService, EmailNotificationService>();
builder.Services.AddScoped<IContentService, ContentService>();
builder.Services.AddScoped<IFileService, FileService>();
builder.Services.AddScoped<IPdfReportService, PdfReportService>();

var app = builder.Build();

// Seed / Migrate PostgreSQL Database using Direct Connection for DDL Safety
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        var userManager = services.GetRequiredService<UserManager<ApplicationUser>>();
        var roleManager = services.GetRequiredService<RoleManager<IdentityRole>>();
        var env = services.GetRequiredService<IWebHostEnvironment>();

        if (usePostgres && !string.IsNullOrWhiteSpace(npgsqlDirectConn))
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

app.UseForwardedHeaders();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        if (context.Request.Path.StartsWithSegments("/api"))
        {
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsJsonAsync(new { error = "An unexpected server error occurred." });
            return;
        }
        context.Response.Redirect("/");
    });
});

app.Use(async (context, next) =>
{
    context.Response.Headers.TryAdd("X-Content-Type-Options", "nosniff");
    context.Response.Headers.TryAdd("X-Frame-Options", "SAMEORIGIN");
    context.Response.Headers.TryAdd("Referrer-Policy", "strict-origin-when-cross-origin");
    context.Response.Headers.TryAdd("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    await next();
});

app.UseResponseCompression();
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        if (ctx.File.Name.Equals("index.html", StringComparison.OrdinalIgnoreCase))
        {
            ctx.Context.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
        }
        else if (ctx.Context.Request.Path.StartsWithSegments("/react-assets"))
        {
            ctx.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        }
        else if (ctx.Context.Request.Path.StartsWithSegments("/images") ||
                 ctx.Context.Request.Path.StartsWithSegments("/css") ||
                 ctx.Context.Request.Path.StartsWithSegments("/lib") ||
                 ctx.Context.Request.Path.StartsWithSegments("/videos"))
        {
            ctx.Context.Response.Headers.CacheControl = "public, max-age=604800";
        }
    }
});

app.UseRouting();
app.UseCors("ReactFrontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Serve React SPA from wwwroot/index.html for all client-side routes when built
var spaIndexPath = Path.Combine(app.Environment.WebRootPath ?? Path.Combine(app.Environment.ContentRootPath, "wwwroot"), "index.html");
if (File.Exists(spaIndexPath))
{
    app.MapFallbackToFile("index.html", new StaticFileOptions
    {
        OnPrepareResponse = ctx =>
        {
            ctx.Context.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
        }
    });
}
else
{
    app.MapControllerRoute(
        name: "default",
        pattern: "{controller=Home}/{action=Index}/{id?}");
}

app.Run();

public partial class Program { }
