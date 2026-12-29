using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using RealEstatePortfolio.Models.Entities;
using System.Text;

namespace RealEstatePortfolio.Data
{
    public static partial class DbInitializer
    {
        public static async Task InitializeAsync(
            ApplicationDbContext context, 
            UserManager<ApplicationUser> userManager, 
            RoleManager<IdentityRole> roleManager,
            IWebHostEnvironment env)
        {
            await context.Database.EnsureCreatedAsync();
            await EnsureBuildingColumnsAsync(context);
            await EnsureInventoryTablesAsync(context);
            await EnsureFinanceTablesAsync(context);

            await SeedRolesAndUsersAsync(userManager, roleManager);
            GeneratePlaceholderAssets(env.WebRootPath);

            if (context.Database.IsNpgsql())
            {
                await MigrateFromLocalSqliteToNeonAsync(context, env.ContentRootPath);
            }

            await SeedPageContentsAsync(context);
            await RemovePlaceholderBuildingsAsync(context);
            await EnsureRecentKhanMansionAsync(context);
            await EnsureTakowaRecentParkAsync(context);
            await EnsureRecentBurichongParkAsync(context);
            await EnsureRecentJahanaraGardenAsync(context);
            await EnsureRecentRenuGardenAsync(context);
            await EnsureRecentSorkarTowerAsync(context);
            await EnsureRecentNoorMansionAsync(context);
            await SeedContactLeadsAsync(context);
            await SeedInventoryAsync(context);
            await SeedFinanceAsync(context);
            await EnsureFullSiteContentAsync(context);
        }

        private static async Task MigrateFromLocalSqliteToNeonAsync(ApplicationDbContext neonContext, string contentRootPath)
        {
            if (await neonContext.Buildings.AnyAsync())
                return;

            var sqlitePath = Path.Combine(contentRootPath, "RealEstatePortfolio.db");
            if (!File.Exists(sqlitePath))
                return;

            var sqliteOptions = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite($"Data Source={sqlitePath}")
                .Options;

            using var sqliteContext = new ApplicationDbContext(sqliteOptions);
            var sqliteBuildings = await sqliteContext.Buildings
                .Include(b => b.Images)
                .Include(b => b.Reviews)
                .AsNoTracking()
                .OrderBy(b => b.Id)
                .ToListAsync();

            if (!sqliteBuildings.Any())
                return;

            foreach (var src in sqliteBuildings)
            {
                var building = new Building
                {
                    Name = src.Name,
                    Slug = src.Slug,
                    Address = src.Address,
                    Latitude = src.Latitude,
                    Longitude = src.Longitude,
                    Status = src.Status,
                    CompletionYear = src.CompletionYear,
                    StructuralFeatures = src.StructuralFeatures,
                    LongDescription = src.LongDescription,
                    BrochurePdfPath = src.BrochurePdfPath,
                    SeoTitle = src.SeoTitle,
                    SeoDescription = src.SeoDescription,
                    SisterConcern = src.SisterConcern,
                    PropertyType = src.PropertyType,
                    PriceStartingFrom = src.PriceStartingFrom,
                    TotalUnits = src.TotalUnits,
                    HandoverDate = src.HandoverDate,
                    Facing = src.Facing,
                    Storied = src.Storied,
                    ApartmentSize = src.ApartmentSize,
                    LandSize = src.LandSize,
                    ApartmentContains = src.ApartmentContains,
                    NeighborhoodSchools = src.NeighborhoodSchools,
                    NeighborhoodHospitals = src.NeighborhoodHospitals,
                    NeighborhoodTransit = src.NeighborhoodTransit,
                    CreatedAt = DateTime.SpecifyKind(src.CreatedAt, DateTimeKind.Utc),
                    Images = src.Images.OrderBy(i => i.DisplayOrder).Select(i => new BuildingImage
                    {
                        ImagePath = i.ImagePath,
                        Caption = i.Caption,
                        IsPrimary = i.IsPrimary,
                        DisplayOrder = i.DisplayOrder
                    }).ToList(),
                    Reviews = src.Reviews.Select(r => new Review
                    {
                        AuthorName = r.AuthorName,
                        Comment = r.Comment,
                        Rating = r.Rating,
                        CreatedAt = DateTime.SpecifyKind(r.CreatedAt, DateTimeKind.Utc)
                    }).ToList()
                };

                neonContext.Buildings.Add(building);
            }

            await neonContext.SaveChangesAsync();
        }

        private static async Task EnsureBuildingColumnsAsync(ApplicationDbContext context)
        {
            if (!context.Database.IsRelational())
                return;

            var isNpgsql = context.Database.IsNpgsql();
            var isSqlServer = context.Database.IsSqlServer();
            var conn = context.Database.GetDbConnection();
            if (conn.State != System.Data.ConnectionState.Open)
                await conn.OpenAsync();

            var existingCols = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            using (var cmd = conn.CreateCommand())
            {
                if (isNpgsql)
                {
                    cmd.CommandText = "SELECT column_name FROM information_schema.columns WHERE table_name = 'Buildings';";
                    using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        existingCols.Add(reader.GetString(0));
                    }
                }
                else if (isSqlServer)
                {
                    cmd.CommandText = "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Buildings';";
                    using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        existingCols.Add(reader.GetString(0));
                    }
                }
                else
                {
                    cmd.CommandText = "PRAGMA table_info('Buildings');";
                    using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        existingCols.Add(reader.GetString(1));
                    }
                }
            }

            var newColumns = new[]
            {
                "HandoverDate",
                "Facing",
                "Storied",
                "ApartmentSize",
                "LandSize",
                "ApartmentContains",
                "NeighborhoodSchools",
                "NeighborhoodHospitals",
                "NeighborhoodTransit"
            };

            foreach (var col in newColumns)
            {
                if (!existingCols.Contains(col))
                {
                    using var alterCmd = conn.CreateCommand();
                    alterCmd.CommandText = isNpgsql
                        ? $"ALTER TABLE \"Buildings\" ADD COLUMN IF NOT EXISTS \"{col}\" TEXT NULL;"
                        : isSqlServer
                        ? $"IF COL_LENGTH('Buildings', '{col}') IS NULL ALTER TABLE [Buildings] ADD [{col}] NVARCHAR(MAX) NULL;"
                        : $"ALTER TABLE Buildings ADD COLUMN {col} TEXT NULL;";
                    await alterCmd.ExecuteNonQueryAsync();
                }
            }
        }

        private static async Task SeedRolesAndUsersAsync(UserManager<ApplicationUser> userManager, RoleManager<IdentityRole> roleManager)
        {
            string[] roles = { "Admin", "Editor" };
            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                {
                    await roleManager.CreateAsync(new IdentityRole(role));
                }
            }

            var adminEmail = "admin@realestate.com";
            var adminUser = await userManager.FindByEmailAsync(adminEmail);
            if (adminUser == null)
            {
                adminUser = new ApplicationUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    FullName = "Master Administrator",
                    EmailConfirmed = true
                };
                var result = await userManager.CreateAsync(adminUser, "Admin@123456!");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(adminUser, "Admin");
                }
            }

            var editorEmail = "editor@realestate.com";
            var editorUser = await userManager.FindByEmailAsync(editorEmail);
            if (editorUser == null)
            {
                editorUser = new ApplicationUser
                {
                    UserName = editorEmail,
                    Email = editorEmail,
                    FullName = "Senior Portfolio Editor",
                    EmailConfirmed = true
                };
                var result = await userManager.CreateAsync(editorUser, "Editor@123456!");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(editorUser, "Editor");
                }
            }
        }
    }
}
