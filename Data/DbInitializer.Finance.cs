using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using RealEstatePortfolio.Models.Entities;

namespace RealEstatePortfolio.Data
{
    public static partial class DbInitializer
    {
        private static async Task EnsureFinanceTablesAsync(ApplicationDbContext context)
        {
            if (!context.Database.IsRelational())
            {
                return;
            }

            if (context.Database.IsNpgsql())
            {
                await context.Database.ExecuteSqlRawAsync(@"
                    CREATE TABLE IF NOT EXISTS ""FinanceAccounts"" (
                        ""Id"" SERIAL PRIMARY KEY,
                        ""AccountCode"" VARCHAR(30) NOT NULL,
                        ""AccountName"" VARCHAR(160) NOT NULL,
                        ""Category"" VARCHAR(40) NOT NULL,
                        ""Company"" VARCHAR(80) NOT NULL,
                        ""BuildingId"" INTEGER NULL REFERENCES ""Buildings""(""Id"") ON DELETE SET NULL,
                        ""DesignationOrWork"" VARCHAR(140) NULL,
                        ""Phone"" VARCHAR(40) NULL,
                        ""FiscalPeriod"" VARCHAR(60) NOT NULL DEFAULT '2024-2025',
                        ""Notes"" VARCHAR(500) NULL,
                        ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE,
                        ""UpdatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
                    );
                    CREATE UNIQUE INDEX IF NOT EXISTS ""IX_FinanceAccounts_Code_Cat_Comp"" ON ""FinanceAccounts"" (""AccountCode"", ""Category"", ""Company"");
                    CREATE INDEX IF NOT EXISTS ""IX_FinanceAccounts_Category"" ON ""FinanceAccounts"" (""Category"");
                    CREATE INDEX IF NOT EXISTS ""IX_FinanceAccounts_Company"" ON ""FinanceAccounts"" (""Company"");

                    CREATE TABLE IF NOT EXISTS ""FinanceTransactions"" (
                        ""Id"" SERIAL PRIMARY KEY,
                        ""AccountId"" INTEGER NOT NULL REFERENCES ""FinanceAccounts""(""Id"") ON DELETE CASCADE,
                        ""BuildingId"" INTEGER NULL REFERENCES ""Buildings""(""Id"") ON DELETE SET NULL,
                        ""EntryDate"" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                        ""VoucherNo"" VARCHAR(40) NOT NULL DEFAULT '',
                        ""Description"" VARCHAR(300) NOT NULL,
                        ""PaymentMethod"" VARCHAR(40) NOT NULL DEFAULT 'Cash',
                        ""CreditAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                        ""DebitAmount"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                        ""EntryKind"" VARCHAR(40) NULL,
                        ""PeriodMonth"" VARCHAR(30) NULL,
                        ""UnitQty"" NUMERIC(18,2) NULL,
                        ""UnitRate"" NUMERIC(18,2) NULL,
                        ""Notes"" VARCHAR(500) NULL,
                        ""CreatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
                    );
                    ALTER TABLE ""FinanceTransactions"" ADD COLUMN IF NOT EXISTS ""EntryKind"" VARCHAR(40) NULL;
                    ALTER TABLE ""FinanceTransactions"" ADD COLUMN IF NOT EXISTS ""PeriodMonth"" VARCHAR(30) NULL;
                    ALTER TABLE ""FinanceTransactions"" ADD COLUMN IF NOT EXISTS ""UnitQty"" NUMERIC(18,2) NULL;
                    ALTER TABLE ""FinanceTransactions"" ADD COLUMN IF NOT EXISTS ""UnitRate"" NUMERIC(18,2) NULL;
                    CREATE INDEX IF NOT EXISTS ""IX_FinanceTransactions_EntryDate"" ON ""FinanceTransactions"" (""EntryDate"");
                    CREATE INDEX IF NOT EXISTS ""IX_FinanceTransactions_VoucherNo"" ON ""FinanceTransactions"" (""VoucherNo"");
                ");
            }
            else if (context.Database.IsSqlite())
            {
                await context.Database.ExecuteSqlRawAsync(@"
                    CREATE TABLE IF NOT EXISTS ""FinanceAccounts"" (
                        ""Id"" INTEGER PRIMARY KEY AUTOINCREMENT,
                        ""AccountCode"" TEXT NOT NULL,
                        ""AccountName"" TEXT NOT NULL,
                        ""Category"" TEXT NOT NULL,
                        ""Company"" TEXT NOT NULL,
                        ""BuildingId"" INTEGER NULL REFERENCES ""Buildings""(""Id"") ON DELETE SET NULL,
                        ""DesignationOrWork"" TEXT NULL,
                        ""Phone"" TEXT NULL,
                        ""FiscalPeriod"" TEXT NOT NULL DEFAULT '2024-2025',
                        ""Notes"" TEXT NULL,
                        ""IsActive"" INTEGER NOT NULL DEFAULT 1,
                        ""UpdatedAt"" TEXT NOT NULL
                    );
                    CREATE UNIQUE INDEX IF NOT EXISTS ""IX_FinanceAccounts_Code_Cat_Comp"" ON ""FinanceAccounts"" (""AccountCode"", ""Category"", ""Company"");

                    CREATE TABLE IF NOT EXISTS ""FinanceTransactions"" (
                        ""Id"" INTEGER PRIMARY KEY AUTOINCREMENT,
                        ""AccountId"" INTEGER NOT NULL REFERENCES ""FinanceAccounts""(""Id"") ON DELETE CASCADE,
                        ""BuildingId"" INTEGER NULL REFERENCES ""Buildings""(""Id"") ON DELETE SET NULL,
                        ""EntryDate"" TEXT NOT NULL,
                        ""VoucherNo"" TEXT NOT NULL DEFAULT '',
                        ""Description"" TEXT NOT NULL,
                        ""PaymentMethod"" TEXT NOT NULL DEFAULT 'Cash',
                        ""CreditAmount"" REAL NOT NULL DEFAULT 0,
                        ""DebitAmount"" REAL NOT NULL DEFAULT 0,
                        ""EntryKind"" TEXT NULL,
                        ""PeriodMonth"" TEXT NULL,
                        ""UnitQty"" REAL NULL,
                        ""UnitRate"" REAL NULL,
                        ""Notes"" TEXT NULL,
                        ""CreatedAt"" TEXT NOT NULL
                    );
                ");

                await EnsureSqliteTransactionColumnsAsync(context);
            }
            else if (context.Database.IsSqlServer())
            {
                await context.Database.ExecuteSqlRawAsync(@"
                    IF OBJECT_ID(N'[dbo].[FinanceAccounts]', N'U') IS NULL
                    BEGIN
                        CREATE TABLE [dbo].[FinanceAccounts] (
                            [Id] INT IDENTITY(1,1) PRIMARY KEY,
                            [AccountCode] NVARCHAR(30) NOT NULL,
                            [AccountName] NVARCHAR(160) NOT NULL,
                            [Category] NVARCHAR(40) NOT NULL,
                            [Company] NVARCHAR(80) NOT NULL,
                            [BuildingId] INT NULL CONSTRAINT [FK_FinanceAccounts_Buildings_BuildingId] FOREIGN KEY REFERENCES [dbo].[Buildings]([Id]) ON DELETE SET NULL,
                            [DesignationOrWork] NVARCHAR(140) NULL,
                            [Phone] NVARCHAR(40) NULL,
                            [FiscalPeriod] NVARCHAR(60) NOT NULL CONSTRAINT [DF_FinanceAccounts_FiscalPeriod] DEFAULT N'2024-2025',
                            [Notes] NVARCHAR(500) NULL,
                            [IsActive] BIT NOT NULL CONSTRAINT [DF_FinanceAccounts_IsActive] DEFAULT 1,
                            [UpdatedAt] DATETIME2 NOT NULL CONSTRAINT [DF_FinanceAccounts_UpdatedAt] DEFAULT SYSUTCDATETIME()
                        );
                        CREATE UNIQUE INDEX [IX_FinanceAccounts_Code_Cat_Comp] ON [dbo].[FinanceAccounts] ([AccountCode], [Category], [Company]);
                        CREATE INDEX [IX_FinanceAccounts_Category] ON [dbo].[FinanceAccounts] ([Category]);
                        CREATE INDEX [IX_FinanceAccounts_Company] ON [dbo].[FinanceAccounts] ([Company]);
                    END;

                    IF OBJECT_ID(N'[dbo].[FinanceTransactions]', N'U') IS NULL
                    BEGIN
                        CREATE TABLE [dbo].[FinanceTransactions] (
                            [Id] INT IDENTITY(1,1) PRIMARY KEY,
                            [AccountId] INT NOT NULL CONSTRAINT [FK_FinanceTransactions_FinanceAccounts_AccountId] FOREIGN KEY REFERENCES [dbo].[FinanceAccounts]([Id]) ON DELETE CASCADE,
                            [BuildingId] INT NULL CONSTRAINT [FK_FinanceTransactions_Buildings_BuildingId] FOREIGN KEY REFERENCES [dbo].[Buildings]([Id]) ON DELETE NO ACTION,
                            [EntryDate] DATETIME2 NOT NULL CONSTRAINT [DF_FinanceTransactions_EntryDate] DEFAULT SYSUTCDATETIME(),
                            [VoucherNo] NVARCHAR(40) NOT NULL CONSTRAINT [DF_FinanceTransactions_VoucherNo] DEFAULT N'',
                            [Description] NVARCHAR(300) NOT NULL,
                            [PaymentMethod] NVARCHAR(40) NOT NULL CONSTRAINT [DF_FinanceTransactions_Method] DEFAULT N'Cash',
                            [CreditAmount] DECIMAL(18,2) NOT NULL CONSTRAINT [DF_FinanceTransactions_Credit] DEFAULT 0,
                            [DebitAmount] DECIMAL(18,2) NOT NULL CONSTRAINT [DF_FinanceTransactions_Debit] DEFAULT 0,
                            [EntryKind] NVARCHAR(40) NULL,
                            [PeriodMonth] NVARCHAR(30) NULL,
                            [UnitQty] DECIMAL(18,2) NULL,
                            [UnitRate] DECIMAL(18,2) NULL,
                            [Notes] NVARCHAR(500) NULL,
                            [CreatedAt] DATETIME2 NOT NULL CONSTRAINT [DF_FinanceTransactions_CreatedAt] DEFAULT SYSUTCDATETIME()
                        );
                        CREATE INDEX [IX_FinanceTransactions_EntryDate] ON [dbo].[FinanceTransactions] ([EntryDate]);
                        CREATE INDEX [IX_FinanceTransactions_VoucherNo] ON [dbo].[FinanceTransactions] ([VoucherNo]);
                    END;

                    IF COL_LENGTH('FinanceTransactions', 'EntryKind') IS NULL ALTER TABLE [FinanceTransactions] ADD [EntryKind] NVARCHAR(40) NULL;
                    IF COL_LENGTH('FinanceTransactions', 'PeriodMonth') IS NULL ALTER TABLE [FinanceTransactions] ADD [PeriodMonth] NVARCHAR(30) NULL;
                    IF COL_LENGTH('FinanceTransactions', 'UnitQty') IS NULL ALTER TABLE [FinanceTransactions] ADD [UnitQty] DECIMAL(18,2) NULL;
                    IF COL_LENGTH('FinanceTransactions', 'UnitRate') IS NULL ALTER TABLE [FinanceTransactions] ADD [UnitRate] DECIMAL(18,2) NULL;
                ");
            }
        }

        private static async Task EnsureSqliteTransactionColumnsAsync(ApplicationDbContext context)
        {
            var conn = context.Database.GetDbConnection();
            var shouldClose = conn.State != System.Data.ConnectionState.Open;
            if (shouldClose)
            {
                await conn.OpenAsync();
            }

            try
            {
                var existing = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                await using (var cmd = conn.CreateCommand())
                {
                    cmd.CommandText = @"PRAGMA table_info(""FinanceTransactions"");";
                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        existing.Add(reader.GetString(1));
                    }
                }

                var alterStatements = new Dictionary<string, string>
                {
                    ["EntryKind"] = @"ALTER TABLE ""FinanceTransactions"" ADD COLUMN ""EntryKind"" TEXT NULL;",
                    ["PeriodMonth"] = @"ALTER TABLE ""FinanceTransactions"" ADD COLUMN ""PeriodMonth"" TEXT NULL;",
                    ["UnitQty"] = @"ALTER TABLE ""FinanceTransactions"" ADD COLUMN ""UnitQty"" REAL NULL;",
                    ["UnitRate"] = @"ALTER TABLE ""FinanceTransactions"" ADD COLUMN ""UnitRate"" REAL NULL;"
                };

                foreach (var kv in alterStatements)
                {
                    if (!existing.Contains(kv.Key))
                    {
                        await context.Database.ExecuteSqlRawAsync(kv.Value);
                    }
                }
            }
            finally
            {
                if (shouldClose)
                {
                    await conn.CloseAsync();
                }
            }
        }

        private static async Task SeedFinanceAsync(ApplicationDbContext context)
        {
            var hasAccounts = await context.FinanceAccounts.AnyAsync();
            var hasDirectorBonus = hasAccounts &&
                await context.FinanceAccounts.AnyAsync(a => a.Category == FinanceAccountCategories.DirectorBonus);

            // Idempotency: once v2 workbook ledgers (including DirectorBonus & line-item EntryKind)
            // are seeded, never touch existing accounts or user transactions again.
            if (hasDirectorBonus)
            {
                return;
            }

            var workbookAccounts = LoadWorkbookSeedAccounts();
            if (workbookAccounts.Count == 0)
            {
                return;
            }

            // One-time upgrade of v1 summary-only seed (52 summary accounts / 88 summary vouchers)
            // to the full line-by-line Excel ledger dataset while keeping any non-seed custom rows intact.
            if (hasAccounts)
            {
                var accCount = await context.FinanceAccounts.CountAsync();
                var txCount = await context.FinanceTransactions.CountAsync();
                var hasAnyEntryKind = await context.FinanceTransactions.AnyAsync(t => t.EntryKind != null);

                if (!hasAnyEntryKind && accCount <= 55 && txCount <= 95)
                {
                    var oldAccounts = await context.FinanceAccounts.Include(a => a.Transactions).ToListAsync();
                    context.FinanceAccounts.RemoveRange(oldAccounts);
                    await context.SaveChangesAsync();
                }
                else
                {
                    // Custom user accounts exist without DirectorBonus: only seed missing DirectorBonus accounts safely
                    await SeedMissingWorkbookAccountsOnlyAsync(context, workbookAccounts);
                    return;
                }
            }

            var buildings = await context.Buildings.AsNoTracking().ToListAsync();
            int? FindBuildingId(string? keyword) =>
                string.IsNullOrWhiteSpace(keyword)
                    ? null
                    : buildings.FirstOrDefault(b => b.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase))?.Id;

            var entities = workbookAccounts
                .Select(src => BuildFinanceAccountEntity(src, FindBuildingId))
                .ToList();

            context.FinanceAccounts.AddRange(entities);
            await context.SaveChangesAsync();
        }

        private static async Task SeedMissingWorkbookAccountsOnlyAsync(
            ApplicationDbContext context,
            List<FinanceWorkbookAccountSeed> workbookAccounts)
        {
            var existingKeys = (await context.FinanceAccounts
                .AsNoTracking()
                .Select(a => new { a.AccountCode, a.Category, a.Company })
                .ToListAsync())
                .Select(k => $"{k.AccountCode}|{k.Category}|{k.Company}")
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var buildings = await context.Buildings.AsNoTracking().ToListAsync();
            int? FindBuildingId(string? keyword) =>
                string.IsNullOrWhiteSpace(keyword)
                    ? null
                    : buildings.FirstOrDefault(b => b.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase))?.Id;

            var additions = workbookAccounts
                .Where(src => !existingKeys.Contains($"{src.AccountCode}|{src.Category}|{src.Company}"))
                .Select(src => BuildFinanceAccountEntity(src, FindBuildingId))
                .ToList();

            if (additions.Count > 0)
            {
                context.FinanceAccounts.AddRange(additions);
                await context.SaveChangesAsync();
            }
        }

        private static FinanceAccount BuildFinanceAccountEntity(
            FinanceWorkbookAccountSeed src,
            Func<string?, int?> findBuildingId)
        {
            var accBuildingId = findBuildingId(src.SiteKeyword);
            var acc = new FinanceAccount
            {
                AccountCode = src.AccountCode,
                AccountName = src.AccountName,
                Category = src.Category,
                Company = src.Company,
                BuildingId = accBuildingId,
                DesignationOrWork = src.DesignationOrWork,
                FiscalPeriod = src.FiscalPeriod,
                Notes = src.Notes,
                IsActive = true,
                UpdatedAt = DateTime.UtcNow
            };

            foreach (var tx in src.Transactions)
            {
                var dt = DateTime.TryParse(tx.EntryDate, out var parsed)
                    ? DateTime.SpecifyKind(parsed, DateTimeKind.Utc)
                    : DateTime.UtcNow;

                acc.Transactions.Add(new FinanceTransaction
                {
                    BuildingId = findBuildingId(tx.SiteKeyword) ?? accBuildingId,
                    EntryDate = dt,
                    VoucherNo = tx.VoucherNo,
                    Description = tx.Description,
                    PaymentMethod = tx.PaymentMethod,
                    EntryKind = tx.EntryKind,
                    PeriodMonth = tx.PeriodMonth,
                    UnitQty = tx.UnitQty,
                    UnitRate = tx.UnitRate,
                    CreditAmount = tx.CreditAmount,
                    DebitAmount = tx.DebitAmount,
                    Notes = tx.Notes,
                    CreatedAt = DateTime.UtcNow
                });
            }

            return acc;
        }

        private static List<FinanceWorkbookAccountSeed> LoadWorkbookSeedAccounts()
        {
            var candidates = new[]
            {
                Path.Combine(AppContext.BaseDirectory, "Data", "Seed", "finance_workbooks.json"),
                Path.Combine(Directory.GetCurrentDirectory(), "Data", "Seed", "finance_workbooks.json")
            };

            var filePath = candidates.FirstOrDefault(File.Exists);
            if (filePath == null)
            {
                return new List<FinanceWorkbookAccountSeed>();
            }

            var json = File.ReadAllText(filePath);
            var payload = JsonSerializer.Deserialize<FinanceWorkbookSeedRoot>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            return payload?.Accounts ?? new List<FinanceWorkbookAccountSeed>();
        }

        private sealed class FinanceWorkbookSeedRoot
        {
            public List<FinanceWorkbookAccountSeed> Accounts { get; set; } = new();
        }

        private sealed class FinanceWorkbookAccountSeed
        {
            public string AccountCode { get; set; } = string.Empty;
            public string AccountName { get; set; } = string.Empty;
            public string Category { get; set; } = FinanceAccountCategories.Payable;
            public string Company { get; set; } = FinanceCompanies.RecentLivingLtd;
            public string? SiteKeyword { get; set; }
            public string? DesignationOrWork { get; set; }
            public string FiscalPeriod { get; set; } = "2024-2025";
            public string? Notes { get; set; }
            public List<FinanceWorkbookTxSeed> Transactions { get; set; } = new();
        }

        private sealed class FinanceWorkbookTxSeed
        {
            public string EntryDate { get; set; } = string.Empty;
            public string VoucherNo { get; set; } = string.Empty;
            public string Description { get; set; } = string.Empty;
            public string PaymentMethod { get; set; } = FinancePaymentMethods.Cash;
            public string? EntryKind { get; set; }
            public string? PeriodMonth { get; set; }
            public decimal? UnitQty { get; set; }
            public decimal? UnitRate { get; set; }
            public decimal CreditAmount { get; set; }
            public decimal DebitAmount { get; set; }
            public string? SiteKeyword { get; set; }
            public string? Notes { get; set; }
        }
    }
}
