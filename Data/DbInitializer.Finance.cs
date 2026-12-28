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
                        ""Notes"" VARCHAR(500) NULL,
                        ""CreatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
                    );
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
                        ""Notes"" TEXT NULL,
                        ""CreatedAt"" TEXT NOT NULL
                    );
                ");
            }
        }

        private static async Task SeedFinanceAsync(ApplicationDbContext context)
        {
            if (await context.FinanceAccounts.AnyAsync())
            {
                return;
            }

            var buildings = await context.Buildings.ToListAsync();
            int? FindBuildingId(string keyword) =>
                buildings.FirstOrDefault(b => b.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase))?.Id;

            int? noorMansionId = FindBuildingId("Noor");
            int? jahanaraId = FindBuildingId("Jahanara");
            int? burichongId = FindBuildingId("Burichong");
            int? khanMansionId = FindBuildingId("Khan");
            int? renuGardenId = FindBuildingId("Renu");

            var seededAccounts = new List<FinanceAccount>();

            void AddAccount(
                string code,
                string name,
                string category,
                string company,
                int? buildingId,
                string workOrDesignation,
                string fiscalPeriod,
                string? notes,
                params (DateTime Date, string VoucherNo, string Desc, string Method, decimal Credit, decimal Debit, int? TxBuildingId)[] entries)
            {
                var account = new FinanceAccount
                {
                    AccountCode = code,
                    AccountName = name,
                    Category = category,
                    Company = company,
                    BuildingId = buildingId,
                    DesignationOrWork = workOrDesignation,
                    FiscalPeriod = fiscalPeriod,
                    Notes = notes,
                    IsActive = true,
                    UpdatedAt = DateTime.UtcNow
                };

                foreach (var entry in entries)
                {
                    account.Transactions.Add(new FinanceTransaction
                    {
                        BuildingId = entry.TxBuildingId ?? buildingId,
                        EntryDate = DateTime.SpecifyKind(entry.Date, DateTimeKind.Utc),
                        VoucherNo = entry.VoucherNo,
                        Description = entry.Desc,
                        PaymentMethod = entry.Method,
                        CreditAmount = entry.Credit,
                        DebitAmount = entry.Debit,
                        CreatedAt = DateTime.UtcNow
                    });
                }

                seededAccounts.Add(account);
            }

            // 1. Payable / Contractor & Supplier Ledgers (Recent Living Ltd: 01.06.2024 - 14.09.2025)
            AddAccount("01", "M/S Khan Jahan Ali", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                jahanaraId, "Brick Purchase & Supply", "2024-2025",
                "Includes brick supplies for Jahanara Garden, Khan Mansion, Renu Garden & RPL opening.",
                (new DateTime(2024, 6, 15), "JV-0101", "Brick supply bills — Jahanara Garden, Khan Mansion & Renu Garden", FinancePaymentMethods.JournalBill, 6500700m, 0m, jahanaraId),
                (new DateTime(2024, 7, 10), "JV-0102", "RPL carry-forward brick supply memo", FinancePaymentMethods.JournalBill, 176000m, 0m, renuGardenId),
                (new DateTime(2025, 8, 25), "PV-0103", "Cumulative supplier payments via bank & cash", FinancePaymentMethods.BankTransfer, 0m, 5700000m, jahanaraId));

            AddAccount("02", "M/S Faruq Construction (Burichong Park)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                burichongId, "Civil & Structural Construction", "2024-2025",
                "Site civil work contractor for Recent Burichong Park.",
                (new DateTime(2024, 7, 1), "JV-0201", "Civil & finishing running bills — Recent Burichong Park", FinancePaymentMethods.JournalBill, 4896105m, 0m, burichongId),
                (new DateTime(2025, 6, 20), "PV-0202", "Contractor bill disbursements to M/S Faruq Construction", FinancePaymentMethods.BankTransfer, 0m, 4678591m, burichongId));

            AddAccount("03", "Rokon Enterprise (Noor Mansion)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                noorMansionId, "Sand Purchase & Earthwork", "2024-2025",
                "Sand supplier for Recent Noor Mansion.",
                (new DateTime(2024, 9, 12), "JV-0301", "Sylhet & local sand supply bills — Noor Mansion", FinancePaymentMethods.JournalBill, 770000m, 0m, noorMansionId),
                (new DateTime(2025, 7, 18), "PV-0302", "Part payment against sand supply", FinancePaymentMethods.Cash, 0m, 400000m, noorMansionId));

            AddAccount("04", "M/S Samir Enterprise", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Construction Material Supply", "2024-2025",
                "General contractor & supply ledger.",
                (new DateTime(2024, 8, 20), "JV-0401", "Material & site supply invoices", FinancePaymentMethods.JournalBill, 875000m, 0m, null),
                (new DateTime(2025, 5, 14), "PV-0402", "Supplier installment payments", FinancePaymentMethods.BankTransfer, 0m, 645000m, null));

            AddAccount("05", "M/S M.R. Door Center", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Door Frame & Shutter Supply", "2024-2025",
                "Wooden door frame & flush door shutter vendor.",
                (new DateTime(2024, 10, 5), "JV-0501", "Timber door frame & shutter fabrication bills", FinancePaymentMethods.JournalBill, 1021700m, 0m, null),
                (new DateTime(2025, 8, 10), "PV-0502", "Cheque & cash payments to M.R. Door Center", FinancePaymentMethods.Cheque, 0m, 933400m, null));

            AddAccount("06", "M/S Mayer Doa Electric (Noor Mansion)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                noorMansionId, "Electrical Installation & Wiring", "2024-2025",
                "Advance balance carried against ongoing electrical work at Noor Mansion.",
                (new DateTime(2024, 11, 2), "JV-0601", "Certified electrical work bills — Noor Mansion", FinancePaymentMethods.JournalBill, 275496m, 0m, noorMansionId),
                (new DateTime(2025, 8, 30), "PV-0602", "Stage & advance payments for electrical work", FinancePaymentMethods.Cash, 0m, 419600m, noorMansionId));

            AddAccount("07", "M/S Gausia Enterprise", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Hardware & Structural Supplies", "2024-2025", null,
                (new DateTime(2024, 8, 8), "JV-0701", "Hardware & building supplies billed", FinancePaymentMethods.JournalBill, 1557453m, 0m, null),
                (new DateTime(2025, 7, 29), "PV-0702", "Settlement transfers to Gausia Enterprise", FinancePaymentMethods.BankTransfer, 0m, 1502453m, null));

            AddAccount("08", "Grill Contractor Shafiq", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                khanMansionId, "MS Grill & Railing Fabrication", "2024-2025", null,
                (new DateTime(2024, 12, 10), "JV-0801", "Window grill & staircase railing bill", FinancePaymentMethods.JournalBill, 111000m, 0m, khanMansionId),
                (new DateTime(2025, 6, 12), "PV-0802", "Labor & fabrication payment", FinancePaymentMethods.Cash, 0m, 103400m, khanMansionId));

            AddAccount("09", "Ayesha Enterprise", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Aggregate & Building Materials", "2024-2025", null,
                (new DateTime(2024, 9, 18), "JV-0901", "Stone chips & aggregate supply bills", FinancePaymentMethods.JournalBill, 780000m, 0m, null),
                (new DateTime(2025, 8, 5), "PV-0902", "Partial payment against supply bills", FinancePaymentMethods.Cheque, 0m, 410000m, null));

            AddAccount("10", "M/S Faruq Construction (Noor Mansion)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                noorMansionId, "Civil & Structural Construction", "2024-2025",
                "Net advance balance against ongoing RCC/brickwork at Recent Noor Mansion.",
                (new DateTime(2024, 6, 25), "JV-1001", "Measured civil construction bills — Noor Mansion", FinancePaymentMethods.JournalBill, 7941376m, 0m, noorMansionId),
                (new DateTime(2025, 9, 10), "PV-1002", "Total stage & mobilization payments disbursed", FinancePaymentMethods.BankTransfer, 0m, 11436734m, noorMansionId));

            AddAccount("11", "Grill Contractor Shafiq (Jahanara)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                jahanaraId, "MS Grill & Railing Fabrication", "2024-2025", null,
                (new DateTime(2025, 1, 15), "JV-1101", "Grill fabrication & fitting bill — Jahanara Garden", FinancePaymentMethods.JournalBill, 78600m, 0m, jahanaraId),
                (new DateTime(2025, 7, 22), "PV-1102", "Payment cleared to Shafiq", FinancePaymentMethods.Cash, 0m, 70400m, jahanaraId));

            AddAccount("12", "Bhai Bhai Enterprise", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Construction Vendor (Advance)", "2024-2025",
                "Advance paid pending final bill submission.",
                (new DateTime(2025, 4, 14), "PV-1201", "Advance disbursement against upcoming material supply", FinancePaymentMethods.BankTransfer, 0m, 1321500m, null));

            AddAccount("13", "Rokon Enterprise (Jahanara)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                jahanaraId, "Sand & Earth Filling", "2024-2025", null,
                (new DateTime(2024, 10, 22), "JV-1301", "Sand & site filling supply — Jahanara Garden", FinancePaymentMethods.JournalBill, 1272500m, 0m, jahanaraId),
                (new DateTime(2025, 8, 19), "PV-1302", "Supplier installment payments", FinancePaymentMethods.Cash, 0m, 750000m, jahanaraId));

            AddAccount("14", "Rasel (Cement)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Cement Supplier", "2024-2025", "Account fully settled.",
                (new DateTime(2024, 11, 10), "JV-1401", "Portland cement delivery invoices", FinancePaymentMethods.JournalBill, 294000m, 0m, null),
                (new DateTime(2025, 3, 28), "PV-1402", "Full & final settlement", FinancePaymentMethods.Cash, 0m, 294000m, null));

            AddAccount("16", "Asia Power Substation", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Substation & Transformer Equipment", "2024-2025",
                "Advance paid for electrical substation installation.",
                (new DateTime(2025, 6, 5), "PV-1601", "Advance payment for transformer & HT/LT switchgear", FinancePaymentMethods.Cheque, 0m, 700000m, null));

            AddAccount("17", "M/S Mayer Doa Electric (Jahanara)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                jahanaraId, "Electrical Installation", "2024-2025",
                "Mobilization advance for Jahanara Garden electrical conduit work.",
                (new DateTime(2025, 7, 1), "PV-1701", "Advance paid for electrical wiring — Jahanara Garden", FinancePaymentMethods.Cash, 0m, 65000m, jahanaraId));

            AddAccount("19", "Citizen Cables Limited", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Electrical Cables & Wire Supply", "2024-2025", null,
                (new DateTime(2024, 9, 30), "JV-1901", "FR electric cables & distribution wire invoices", FinancePaymentMethods.JournalBill, 2444300m, 0m, null),
                (new DateTime(2025, 9, 4), "PV-1902", "Cheque & bank transfers to Citizen Cables", FinancePaymentMethods.BankTransfer, 0m, 2286800m, null));

            AddAccount("21", "M/S M.R. Sanitary House", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                null, "Sanitary & Plumbing Fittings", "2024-2025", null,
                (new DateTime(2025, 2, 11), "JV-2101", "Sanitaryware, UPVC pipes & bath fittings bills", FinancePaymentMethods.JournalBill, 369000m, 0m, null),
                (new DateTime(2025, 8, 27), "PV-2102", "Part payment on sanitary bills", FinancePaymentMethods.Cash, 0m, 150000m, null));

            AddAccount("23", "M/S Faruq Construction (Jahanara)", FinanceAccountCategories.Payable, FinanceCompanies.RecentLivingLtd,
                jahanaraId, "Civil & Structural Construction", "2024-2025", null,
                (new DateTime(2024, 6, 18), "JV-2301", "RCC & masonry construction bills — Jahanara Garden", FinancePaymentMethods.JournalBill, 6204044m, 0m, jahanaraId),
                (new DateTime(2025, 9, 12), "PV-2302", "Progress bill payments to Faruq Construction", FinancePaymentMethods.BankTransfer, 0m, 6134700m, jahanaraId));

            // 2. Investor Principal Ledgers (Recent Living Ltd: 01.06.2024 - 30.06.2025)
            AddAccount("INV-01", "Md. Shafiqur Rahman", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 6, 1), "RV-3001", "Opening & cumulative capital investment", FinancePaymentMethods.BankTransfer, 11960000m, 0m, null),
                (new DateTime(2025, 5, 15), "PV-3002", "Capital withdrawal / adjustment", FinancePaymentMethods.BankTransfer, 0m, 1260000m, null));

            AddAccount("INV-02", "Nurunnahar Bhuiyan", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 6, 1), "RV-3003", "Principal capital deposits", FinancePaymentMethods.BankTransfer, 12000000m, 0m, null),
                (new DateTime(2025, 4, 20), "PV-3004", "Partial principal refund", FinancePaymentMethods.Cheque, 0m, 6800000m, null));

            AddAccount("INV-03", "Md. Abul Kashem Liton", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 6, 10), "RV-3005", "Investor capital contribution", FinancePaymentMethods.BankTransfer, 5200000m, 0m, null),
                (new DateTime(2025, 3, 12), "PV-3006", "Partial capital withdrawal", FinancePaymentMethods.BankTransfer, 0m, 1000000m, null));

            AddAccount("INV-04", "Md. Zahir Ahmed", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 6, 15), "RV-3007", "Principal investment deposit", FinancePaymentMethods.BankTransfer, 1500000m, 0m, null));

            AddAccount("INV-05", "Anowara Akter Sumi", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 6, 20), "RV-3008", "Principal investment deposit", FinancePaymentMethods.BankTransfer, 1500000m, 0m, null),
                (new DateTime(2025, 2, 18), "PV-3009", "Partial principal withdrawal", FinancePaymentMethods.Cheque, 0m, 700000m, null));

            AddAccount("INV-06", "Sabina Yasmin", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 7, 5), "RV-3010", "Principal investment deposit", FinancePaymentMethods.BankTransfer, 600000m, 0m, null));

            AddAccount("INV-07", "Taslima Akter", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 7, 8), "RV-3011", "Principal investment deposit", FinancePaymentMethods.BankTransfer, 850000m, 0m, null),
                (new DateTime(2025, 4, 2), "PV-3012", "Partial capital withdrawal", FinancePaymentMethods.Cash, 0m, 400000m, null));

            AddAccount("INV-08", "Jashimuddin (Noakhali)", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 7, 12), "RV-3013", "Principal investment deposit", FinancePaymentMethods.BankTransfer, 250000m, 0m, null),
                (new DateTime(2025, 3, 25), "PV-3014", "Partial capital withdrawal", FinancePaymentMethods.Cash, 0m, 100000m, null));

            AddAccount("INV-09", "Md. Shafiqur Rahman (Debipur)", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Investor Capital Account", "2024-2025", null,
                (new DateTime(2024, 7, 18), "RV-3015", "Principal investment deposit", FinancePaymentMethods.BankTransfer, 650000m, 0m, null),
                (new DateTime(2025, 5, 8), "PV-3016", "Capital withdrawal settlements", FinancePaymentMethods.BankTransfer, 0m, 570000m, null));

            AddAccount("INV-10", "Bellway Multipurpose Cooperative Society", FinanceAccountCategories.Investment, FinanceCompanies.RecentLivingLtd,
                null, "Institutional Investor Capital", "2024-2025", null,
                (new DateTime(2024, 8, 1), "RV-3017", "Institutional investment deposit", FinancePaymentMethods.BankTransfer, 500000m, 0m, null),
                (new DateTime(2025, 6, 15), "PV-3018", "Capital redemption installment", FinancePaymentMethods.Cheque, 0m, 481000m, null));

            // 3. Profit of Investment Ledgers (Recent Living Ltd: 01.06.2024 - 30.06.2025)
            AddAccount("PRF-01", "Nurunnahar Bhuiyan", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4001", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 300000m, 0m, null),
                (new DateTime(2025, 6, 22), "PV-4002", "Profit payout disbursed", FinancePaymentMethods.BankTransfer, 0m, 100000m, null));

            AddAccount("PRF-02", "Md. Shafiqur Rahman", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4003", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 350450m, 0m, null),
                (new DateTime(2025, 6, 25), "PV-4004", "Profit payout disbursed", FinancePaymentMethods.BankTransfer, 0m, 154300m, null));

            AddAccount("PRF-03", "Jashimuddin (Noakhali)", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4005", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 20867m, 0m, null));

            AddAccount("PRF-04", "Md. Zahir Ahmed", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4006", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 138500m, 0m, null),
                (new DateTime(2025, 6, 24), "PV-4007", "Partial profit payout", FinancePaymentMethods.Cash, 0m, 50000m, null));

            AddAccount("PRF-05", "Taslima Begum", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4008", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 23600m, 0m, null));

            AddAccount("PRF-06", "Anowara Akter Sumi", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4009", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 71000m, 0m, null));

            AddAccount("PRF-07", "Md. Shafiqur Rahman (Debipur)", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4010", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 6500m, 0m, null));

            AddAccount("PRF-08", "Sabina Yasmin", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4011", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 18000m, 0m, null));

            AddAccount("PRF-09", "Shiulie Akter", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4012", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 15000m, 0m, null),
                (new DateTime(2025, 6, 26), "PV-4013", "Profit payout disbursed", FinancePaymentMethods.Cash, 0m, 12000m, null));

            AddAccount("PRF-10", "Md. Abul Kashem Liton", FinanceAccountCategories.InvestmentProfit, FinanceCompanies.RecentLivingLtd,
                null, "Investment Profit Share", "2024-2025", null,
                (new DateTime(2025, 6, 1), "JV-4014", "Declared FY 2024-25 profit share", FinancePaymentMethods.JournalBill, 104100m, 0m, null),
                (new DateTime(2025, 6, 27), "PV-4015", "Profit payout disbursed", FinancePaymentMethods.BankTransfer, 0m, 100000m, null));

            // 4. Director Share Capital Ledgers (Recent Properties Ltd: 01.07.2019 - 30.06.2020)
            AddAccount("DC-01", "Md. Shafiqur Rahman", FinanceAccountCategories.DirectorCapital, FinanceCompanies.RecentPropertiesLtd,
                null, "Managing Director — Share Capital", "2019-2020", "Director Share Capital & Bonus Ledger.",
                (new DateTime(2019, 7, 1), "CR-5001", "Paid-up director share capital", FinancePaymentMethods.BankTransfer, 450000m, 0m, null));

            AddAccount("DC-02", "Md. Moazzem Hossain", FinanceAccountCategories.DirectorCapital, FinanceCompanies.RecentPropertiesLtd,
                null, "Director — Share Capital", "2019-2020", "Director Share Capital & Bonus Ledger.",
                (new DateTime(2019, 7, 1), "CR-5002", "Paid-up director share capital", FinancePaymentMethods.BankTransfer, 1700000m, 0m, null));

            AddAccount("DC-04", "Mst. Nurunnahar Bhuiyan", FinanceAccountCategories.DirectorCapital, FinanceCompanies.RecentPropertiesLtd,
                null, "Chairman — Share Capital", "2019-2020", "Zero opening balance in 2019-2020 register.",
                (new DateTime(2019, 7, 1), "CR-5004", "Opening capital register entry", FinancePaymentMethods.Adjustment, 0m, 0m, null));

            AddAccount("DC-05", "Fatema Akter", FinanceAccountCategories.DirectorCapital, FinanceCompanies.RecentPropertiesLtd,
                null, "Director — Share Capital", "2019-2020", "Zero opening balance in 2019-2020 register.",
                (new DateTime(2019, 7, 1), "CR-5005", "Opening capital register entry", FinancePaymentMethods.Adjustment, 0m, 0m, null));

            // 5. Staff Salary & Allowances Ledgers (Recent Living Ltd)
            AddAccount("SAL-01", "Nurunnahar Bhuiyan", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                null, "Chairman", "2024-2025", "Honorarium / salary register.",
                (new DateTime(2025, 6, 30), "SL-6001", "FY register entry", FinancePaymentMethods.Adjustment, 0m, 0m, null));

            AddAccount("SAL-02", "Md. Shafiqur Rahman", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                null, "Managing Director", "2024-2025", null,
                (new DateTime(2025, 6, 30), "SL-6002", "FY register entry", FinancePaymentMethods.Adjustment, 0m, 0m, null));

            AddAccount("SAL-03", "Md. Mushfiqur Rahman", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                null, "Accountant", "2024-2025", null,
                (new DateTime(2025, 6, 30), "SL-6003", "FY register entry", FinancePaymentMethods.Adjustment, 0m, 0m, null));

            AddAccount("SAL-04", "Md. Shamsul Alam", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                null, "Office Assistant", "2024-2025", null,
                (new DateTime(2025, 5, 31), "SL-6004", "Salary & allowances accrued", FinancePaymentMethods.JournalBill, 42000m, 0m, null),
                (new DateTime(2025, 6, 5), "PV-6005", "Salary disbursed", FinancePaymentMethods.Cash, 0m, 21000m, null));

            AddAccount("SAL-05", "Md. Rabbi Alam", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                null, "Driver", "2024-2025", "Settled in full.",
                (new DateTime(2025, 5, 31), "SL-6006", "Salary accrued", FinancePaymentMethods.JournalBill, 9500m, 0m, null),
                (new DateTime(2025, 6, 5), "PV-6007", "Salary paid in full", FinancePaymentMethods.Cash, 0m, 9500m, null));

            AddAccount("SAL-06", "Md. Tofael Ahammad", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                noorMansionId, "Project Engineer", "2024-2025", null,
                (new DateTime(2025, 5, 31), "SL-6008", "Engineering salary accrued", FinancePaymentMethods.JournalBill, 50000m, 0m, noorMansionId),
                (new DateTime(2025, 6, 5), "PV-6009", "Salary disbursement", FinancePaymentMethods.BankTransfer, 0m, 20000m, noorMansionId));

            AddAccount("SAL-07", "Engr. Warech", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                jahanaraId, "Site Engineer", "2024-2025", null,
                (new DateTime(2025, 5, 31), "SL-6010", "Engineering salary accrued", FinancePaymentMethods.JournalBill, 40000m, 0m, jahanaraId),
                (new DateTime(2025, 6, 5), "PV-6011", "Salary disbursement", FinancePaymentMethods.BankTransfer, 0m, 20000m, jahanaraId));

            AddAccount("SAL-08", "Md. Muhib", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                burichongId, "Site Security Guard", "2024-2025", "Advance salary balance of BDT 3,000.",
                (new DateTime(2025, 5, 31), "SL-6012", "Salary accrued", FinancePaymentMethods.JournalBill, 5000m, 0m, burichongId),
                (new DateTime(2025, 6, 5), "PV-6013", "Salary & advance paid", FinancePaymentMethods.Cash, 0m, 8000m, burichongId));

            AddAccount("SAL-09", "Zobayer Hossain", FinanceAccountCategories.Salary, FinanceCompanies.RecentLivingLtd,
                khanMansionId, "Site Security Guard", "2024-2025", "Advance salary balance of BDT 2,000.",
                (new DateTime(2025, 5, 31), "SL-6014", "Salary accrued", FinancePaymentMethods.JournalBill, 8500m, 0m, khanMansionId),
                (new DateTime(2025, 6, 5), "PV-6015", "Salary & advance paid", FinancePaymentMethods.Cash, 0m, 10500m, khanMansionId));

            context.FinanceAccounts.AddRange(seededAccounts);
            await context.SaveChangesAsync();
        }
    }
}
