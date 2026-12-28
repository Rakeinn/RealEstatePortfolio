using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Services;
using System.ComponentModel.DataAnnotations;

namespace RealEstatePortfolio.Controllers.Api
{
    [Route("api/admin/finance")]
    [ApiController]
    [Authorize(Roles = "Admin,Editor")]
    public class FinanceApiController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IPdfReportService _pdfReportService;

        public FinanceApiController(ApplicationDbContext context, IPdfReportService? pdfReportService = null)
        {
            _context = context;
            _pdfReportService = pdfReportService ?? new PdfReportService();
        }

        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary([FromQuery] string? company, [FromQuery] int? buildingId)
        {
            var accountsQuery = _context.FinanceAccounts
                .AsNoTracking()
                .Include(a => a.Building)
                .Include(a => a.Transactions)
                    .ThenInclude(t => t.Building)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(company))
            {
                accountsQuery = accountsQuery.Where(a => a.Company == company.Trim());
            }

            if (buildingId.HasValue)
            {
                accountsQuery = accountsQuery.Where(a => a.BuildingId == buildingId.Value ||
                    a.Transactions.Any(t => t.BuildingId == buildingId.Value));
            }

            var accounts = await accountsQuery.ToListAsync();

            decimal SumCredit(string category) => accounts
                .Where(a => a.Category == category)
                .SelectMany(a => a.Transactions.Where(t => !buildingId.HasValue || t.BuildingId == buildingId.Value || a.BuildingId == buildingId.Value))
                .Sum(t => t.CreditAmount);

            decimal SumDebit(string category) => accounts
                .Where(a => a.Category == category)
                .SelectMany(a => a.Transactions.Where(t => !buildingId.HasValue || t.BuildingId == buildingId.Value || a.BuildingId == buildingId.Value))
                .Sum(t => t.DebitAmount);

            var categorySummaries = FinanceAccountCategories.All.Select(cat =>
            {
                var catAccounts = accounts.Where(a => a.Category == cat).ToList();
                var totalCredit = SumCredit(cat);
                var totalDebit = SumDebit(cat);
                return new
                {
                    category = cat,
                    accountCount = catAccounts.Count,
                    totalCredit,
                    totalDebit,
                    netBalance = totalCredit - totalDebit
                };
            }).ToList();

            var projectBreakdown = accounts
                .SelectMany(a => a.Transactions.Select(t => new { Account = a, Tx = t }))
                .Where(x => x.Tx.BuildingId.HasValue || x.Account.BuildingId.HasValue)
                .GroupBy(x => x.Tx.BuildingId ?? x.Account.BuildingId!.Value)
                .Select(g =>
                {
                    var buildingName = g.First().Tx.Building?.Name
                        ?? g.First().Account.Building?.Name
                        ?? $"Project #{g.Key}";
                    var billed = g.Where(x => x.Account.Category == FinanceAccountCategories.Payable).Sum(x => x.Tx.CreditAmount);
                    var paid = g.Where(x => x.Account.Category == FinanceAccountCategories.Payable).Sum(x => x.Tx.DebitAmount);
                    var siteSalary = g.Where(x => x.Account.Category == FinanceAccountCategories.Salary).Sum(x => x.Tx.DebitAmount);
                    return new
                    {
                        buildingId = g.Key,
                        buildingName,
                        payableBilled = billed,
                        payablePaid = paid,
                        payableNet = billed - paid,
                        salaryDisbursed = siteSalary,
                        voucherCount = g.Count()
                    };
                })
                .OrderByDescending(p => p.payableBilled + p.payablePaid)
                .ToList();

            var txQuery = _context.FinanceTransactions
                .AsNoTracking()
                .Include(t => t.Account)
                .Include(t => t.Building)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(company))
            {
                txQuery = txQuery.Where(t => t.Account != null && t.Account.Company == company.Trim());
            }

            if (buildingId.HasValue)
            {
                txQuery = txQuery.Where(t => t.BuildingId == buildingId.Value || (t.Account != null && t.Account.BuildingId == buildingId.Value));
            }

            var recentVouchers = await txQuery
                .OrderByDescending(t => t.EntryDate)
                .ThenByDescending(t => t.Id)
                .Take(12)
                .Select(t => new
                {
                    t.Id,
                    t.AccountId,
                    accountCode = t.Account != null ? t.Account.AccountCode : "",
                    accountName = t.Account != null ? t.Account.AccountName : "",
                    category = t.Account != null ? t.Account.Category : "",
                    company = t.Account != null ? t.Account.Company : "",
                    buildingId = t.BuildingId ?? (t.Account != null ? t.Account.BuildingId : null),
                    buildingName = t.Building != null ? t.Building.Name : (t.Account != null && t.Account.Building != null ? t.Account.Building.Name : null),
                    t.EntryDate,
                    t.VoucherNo,
                    t.Description,
                    t.PaymentMethod,
                    t.EntryKind,
                    t.PeriodMonth,
                    t.UnitQty,
                    t.UnitRate,
                    t.CreditAmount,
                    t.DebitAmount
                })
                .ToListAsync();

            var totalTransactions = await txQuery.CountAsync();

            return Ok(new
            {
                totalAccounts = accounts.Count,
                totalTransactions,
                categories = categorySummaries,
                projectBreakdown,
                recentVouchers,
                availableCategories = FinanceAccountCategories.All,
                availableCompanies = FinanceCompanies.All,
                availablePaymentMethods = FinancePaymentMethods.All
            });
        }

        [HttpGet("accounts")]
        public async Task<IActionResult> GetAccounts(
            [FromQuery] string? category,
            [FromQuery] string? company,
            [FromQuery] int? buildingId,
            [FromQuery] string? search,
            [FromQuery] bool? onlyNonZero)
        {
            var query = _context.FinanceAccounts
                .AsNoTracking()
                .Include(a => a.Building)
                .Include(a => a.Transactions)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(category))
            {
                query = query.Where(a => a.Category == category.Trim());
            }

            if (!string.IsNullOrWhiteSpace(company))
            {
                query = query.Where(a => a.Company == company.Trim());
            }

            if (buildingId.HasValue)
            {
                query = query.Where(a => a.BuildingId == buildingId.Value ||
                    a.Transactions.Any(t => t.BuildingId == buildingId.Value));
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(a =>
                    a.AccountName.ToLower().Contains(term) ||
                    a.AccountCode.ToLower().Contains(term) ||
                    (a.DesignationOrWork != null && a.DesignationOrWork.ToLower().Contains(term)) ||
                    (a.Notes != null && a.Notes.ToLower().Contains(term)));
            }

            var accounts = await query
                .OrderBy(a => a.Category)
                .ThenBy(a => a.AccountCode)
                .ThenBy(a => a.AccountName)
                .ToListAsync();

            var result = accounts.Select(a =>
            {
                var totalCredit = a.Transactions.Sum(t => t.CreditAmount);
                var totalDebit = a.Transactions.Sum(t => t.DebitAmount);
                var balance = totalCredit - totalDebit;
                return new
                {
                    a.Id,
                    a.AccountCode,
                    a.AccountName,
                    a.Category,
                    a.Company,
                    a.BuildingId,
                    buildingName = a.Building?.Name,
                    a.DesignationOrWork,
                    a.Phone,
                    a.FiscalPeriod,
                    a.Notes,
                    a.IsActive,
                    a.UpdatedAt,
                    totalCredit,
                    totalDebit,
                    balance,
                    transactionCount = a.Transactions.Count,
                    lastEntryDate = a.Transactions.OrderByDescending(t => t.EntryDate).Select(t => (DateTime?)t.EntryDate).FirstOrDefault()
                };
            });

            if (onlyNonZero == true)
            {
                result = result.Where(r => r.balance != 0 || r.totalCredit != 0 || r.totalDebit != 0);
            }

            return Ok(result.ToList());
        }

        [HttpGet("accounts/{id:int}")]
        public async Task<IActionResult> GetAccountLedger(int id)
        {
            var account = await _context.FinanceAccounts
                .AsNoTracking()
                .Include(a => a.Building)
                .Include(a => a.Transactions)
                    .ThenInclude(t => t.Building)
                .FirstOrDefaultAsync(a => a.Id == id);

            if (account == null)
            {
                return NotFound(new { error = "Ledger account not found." });
            }

            decimal running = 0;
            var entries = account.Transactions
                .OrderBy(t => t.EntryDate)
                .ThenBy(t => t.Id)
                .Select(t =>
                {
                    running += (t.CreditAmount - t.DebitAmount);
                    return new
                    {
                        t.Id,
                        t.AccountId,
                        t.BuildingId,
                        buildingName = t.Building?.Name ?? account.Building?.Name,
                        t.EntryDate,
                        t.VoucherNo,
                        t.Description,
                        t.PaymentMethod,
                        t.EntryKind,
                        t.PeriodMonth,
                        t.UnitQty,
                        t.UnitRate,
                        t.CreditAmount,
                        t.DebitAmount,
                        runningBalance = running,
                        t.Notes,
                        t.CreatedAt
                    };
                })
                .ToList();

            var totalCredit = entries.Sum(e => e.CreditAmount);
            var totalDebit = entries.Sum(e => e.DebitAmount);

            return Ok(new
            {
                account = new
                {
                    account.Id,
                    account.AccountCode,
                    account.AccountName,
                    account.Category,
                    account.Company,
                    account.BuildingId,
                    buildingName = account.Building?.Name,
                    account.DesignationOrWork,
                    account.Phone,
                    account.FiscalPeriod,
                    account.Notes,
                    account.IsActive,
                    account.UpdatedAt,
                    totalCredit,
                    totalDebit,
                    balance = totalCredit - totalDebit,
                    transactionCount = entries.Count
                },
                transactions = entries
            });
        }

        [HttpPost("accounts")]
        public async Task<IActionResult> CreateAccount([FromBody] FinanceAccountUpsertDto dto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (!FinanceAccountCategories.All.Contains(dto.Category))
            {
                return BadRequest(new { error = "Invalid account category." });
            }

            var company = string.IsNullOrWhiteSpace(dto.Company)
                ? FinanceCompanies.RecentLivingLtd
                : dto.Company.Trim();

            var code = string.IsNullOrWhiteSpace(dto.AccountCode)
                ? await GenerateNextCodeAsync(dto.Category, company)
                : dto.AccountCode.Trim();

            var duplicate = await _context.FinanceAccounts.AnyAsync(a =>
                a.AccountCode == code && a.Category == dto.Category && a.Company == company);
            if (duplicate)
            {
                return Conflict(new { error = $"Account code '{code}' already exists in {dto.Category} ({company})." });
            }

            if (dto.BuildingId.HasValue && !await _context.Buildings.AnyAsync(b => b.Id == dto.BuildingId.Value))
            {
                return BadRequest(new { error = "Selected building/project does not exist." });
            }

            var account = new FinanceAccount
            {
                AccountCode = code,
                AccountName = dto.AccountName.Trim(),
                Category = dto.Category,
                Company = company,
                BuildingId = dto.BuildingId,
                DesignationOrWork = dto.DesignationOrWork?.Trim(),
                Phone = dto.Phone?.Trim(),
                FiscalPeriod = string.IsNullOrWhiteSpace(dto.FiscalPeriod) ? "2025-2026" : dto.FiscalPeriod.Trim(),
                Notes = dto.Notes?.Trim(),
                IsActive = dto.IsActive,
                UpdatedAt = DateTime.UtcNow
            };

            if ((dto.OpeningCredit ?? 0m) > 0m || (dto.OpeningDebit ?? 0m) > 0m)
            {
                account.Transactions.Add(new FinanceTransaction
                {
                    BuildingId = dto.BuildingId,
                    EntryDate = DateTime.UtcNow,
                    VoucherNo = $"OB-{code}",
                    Description = "Opening ledger balance",
                    PaymentMethod = FinancePaymentMethods.Adjustment,
                    CreditAmount = Math.Max(0m, dto.OpeningCredit ?? 0m),
                    DebitAmount = Math.Max(0m, dto.OpeningDebit ?? 0m),
                    CreatedAt = DateTime.UtcNow
                });
            }

            _context.FinanceAccounts.Add(account);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Ledger account created.", id = account.Id, accountCode = account.AccountCode });
        }

        [HttpPut("accounts/{id:int}")]
        public async Task<IActionResult> UpdateAccount(int id, [FromBody] FinanceAccountUpsertDto dto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var account = await _context.FinanceAccounts.FindAsync(id);
            if (account == null)
            {
                return NotFound(new { error = "Ledger account not found." });
            }

            if (!FinanceAccountCategories.All.Contains(dto.Category))
            {
                return BadRequest(new { error = "Invalid account category." });
            }

            var company = string.IsNullOrWhiteSpace(dto.Company)
                ? FinanceCompanies.RecentLivingLtd
                : dto.Company.Trim();
            var code = string.IsNullOrWhiteSpace(dto.AccountCode) ? account.AccountCode : dto.AccountCode.Trim();

            var duplicate = await _context.FinanceAccounts.AnyAsync(a =>
                a.Id != id && a.AccountCode == code && a.Category == dto.Category && a.Company == company);
            if (duplicate)
            {
                return Conflict(new { error = $"Another account already uses code '{code}' in {dto.Category}." });
            }

            if (dto.BuildingId.HasValue && !await _context.Buildings.AnyAsync(b => b.Id == dto.BuildingId.Value))
            {
                return BadRequest(new { error = "Selected building/project does not exist." });
            }

            account.AccountCode = code;
            account.AccountName = dto.AccountName.Trim();
            account.Category = dto.Category;
            account.Company = company;
            account.BuildingId = dto.BuildingId;
            account.DesignationOrWork = dto.DesignationOrWork?.Trim();
            account.Phone = dto.Phone?.Trim();
            account.FiscalPeriod = string.IsNullOrWhiteSpace(dto.FiscalPeriod) ? account.FiscalPeriod : dto.FiscalPeriod.Trim();
            account.Notes = dto.Notes?.Trim();
            account.IsActive = dto.IsActive;
            account.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Ledger account updated.", id = account.Id });
        }

        [HttpDelete("accounts/{id:int}")]
        public async Task<IActionResult> DeleteAccount(int id)
        {
            var account = await _context.FinanceAccounts.FindAsync(id);
            if (account == null)
            {
                return NotFound(new { error = "Ledger account not found." });
            }

            _context.FinanceAccounts.Remove(account);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Ledger account deleted." });
        }

        [HttpGet("transactions")]
        public async Task<IActionResult> GetTransactions(
            [FromQuery] int? accountId,
            [FromQuery] string? category,
            [FromQuery] string? company,
            [FromQuery] int? buildingId,
            [FromQuery] string? entryKind,
            [FromQuery] string? periodMonth,
            [FromQuery] string? search,
            [FromQuery] int limit = 500)
        {
            var safeLimit = Math.Clamp(limit, 1, 1000);
            var query = _context.FinanceTransactions
                .AsNoTracking()
                .Include(t => t.Account)
                .Include(t => t.Building)
                .AsQueryable();

            if (accountId.HasValue)
            {
                query = query.Where(t => t.AccountId == accountId.Value);
            }

            if (!string.IsNullOrWhiteSpace(category))
            {
                query = query.Where(t => t.Account != null && t.Account.Category == category.Trim());
            }

            if (!string.IsNullOrWhiteSpace(company))
            {
                query = query.Where(t => t.Account != null && t.Account.Company == company.Trim());
            }

            if (buildingId.HasValue)
            {
                query = query.Where(t => t.BuildingId == buildingId.Value || (t.Account != null && t.Account.BuildingId == buildingId.Value));
            }

            if (!string.IsNullOrWhiteSpace(entryKind))
            {
                query = query.Where(t => t.EntryKind == entryKind.Trim());
            }

            if (!string.IsNullOrWhiteSpace(periodMonth))
            {
                query = query.Where(t => t.PeriodMonth == periodMonth.Trim());
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(t =>
                    t.Description.ToLower().Contains(term) ||
                    t.VoucherNo.ToLower().Contains(term) ||
                    (t.PeriodMonth != null && t.PeriodMonth.ToLower().Contains(term)) ||
                    (t.Account != null && (t.Account.AccountName.ToLower().Contains(term) || t.Account.AccountCode.ToLower().Contains(term))));
            }

            var items = await query
                .OrderByDescending(t => t.EntryDate)
                .ThenByDescending(t => t.Id)
                .Take(safeLimit)
                .Select(t => new
                {
                    t.Id,
                    t.AccountId,
                    accountCode = t.Account != null ? t.Account.AccountCode : "",
                    accountName = t.Account != null ? t.Account.AccountName : "",
                    category = t.Account != null ? t.Account.Category : "",
                    company = t.Account != null ? t.Account.Company : "",
                    t.BuildingId,
                    buildingName = t.Building != null ? t.Building.Name : null,
                    t.EntryDate,
                    t.VoucherNo,
                    t.Description,
                    t.PaymentMethod,
                    t.EntryKind,
                    t.PeriodMonth,
                    t.UnitQty,
                    t.UnitRate,
                    t.CreditAmount,
                    t.DebitAmount,
                    t.Notes,
                    t.CreatedAt
                })
                .ToListAsync();

            return Ok(items);
        }

        [HttpPost("transactions")]
        public async Task<IActionResult> CreateTransaction([FromBody] FinanceTransactionUpsertDto dto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var account = await _context.FinanceAccounts.FindAsync(dto.AccountId);
            if (account == null)
            {
                return BadRequest(new { error = "Selected ledger account does not exist." });
            }

            if (dto.BuildingId.HasValue && !await _context.Buildings.AnyAsync(b => b.Id == dto.BuildingId.Value))
            {
                return BadRequest(new { error = "Selected project site does not exist." });
            }

            var validation = NormalizeAndValidateVoucherAmounts(dto, account.Category, out var credit, out var debit, out var entryKind);
            if (validation != null)
            {
                return validation;
            }

            var entryDate = dto.EntryDate.HasValue
                ? DateTime.SpecifyKind(dto.EntryDate.Value, DateTimeKind.Utc)
                : DateTime.UtcNow;

            var method = string.IsNullOrWhiteSpace(dto.PaymentMethod)
                ? (debit > 0m ? FinancePaymentMethods.Cash : FinancePaymentMethods.JournalBill)
                : dto.PaymentMethod.Trim();

            var voucherNo = string.IsNullOrWhiteSpace(dto.VoucherNo)
                ? $"{(debit > 0m ? "PV" : "JV")}-{DateTime.UtcNow:yyMMddHHmm}"
                : dto.VoucherNo.Trim();

            var tx = new FinanceTransaction
            {
                AccountId = dto.AccountId,
                BuildingId = dto.BuildingId ?? account.BuildingId,
                EntryDate = entryDate,
                VoucherNo = voucherNo,
                Description = dto.Description.Trim(),
                PaymentMethod = method,
                EntryKind = entryKind,
                PeriodMonth = dto.PeriodMonth?.Trim(),
                UnitQty = dto.UnitQty,
                UnitRate = dto.UnitRate,
                CreditAmount = credit,
                DebitAmount = debit,
                Notes = dto.Notes?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            account.UpdatedAt = DateTime.UtcNow;
            _context.FinanceTransactions.Add(tx);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Voucher recorded.", id = tx.Id, voucherNo = tx.VoucherNo });
        }

        [HttpPut("transactions/{id:int}")]
        public async Task<IActionResult> UpdateTransaction(int id, [FromBody] FinanceTransactionUpsertDto dto)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            var tx = await _context.FinanceTransactions.FindAsync(id);
            if (tx == null)
            {
                return NotFound(new { error = "Voucher entry not found." });
            }

            var account = await _context.FinanceAccounts.FindAsync(dto.AccountId);
            if (account == null)
            {
                return BadRequest(new { error = "Selected ledger account does not exist." });
            }

            var validation = NormalizeAndValidateVoucherAmounts(dto, account.Category, out var credit, out var debit, out var entryKind);
            if (validation != null)
            {
                return validation;
            }

            tx.AccountId = dto.AccountId;
            tx.BuildingId = dto.BuildingId;
            if (dto.EntryDate.HasValue)
            {
                tx.EntryDate = DateTime.SpecifyKind(dto.EntryDate.Value, DateTimeKind.Utc);
            }
            tx.VoucherNo = string.IsNullOrWhiteSpace(dto.VoucherNo) ? tx.VoucherNo : dto.VoucherNo.Trim();
            tx.Description = dto.Description.Trim();
            tx.PaymentMethod = string.IsNullOrWhiteSpace(dto.PaymentMethod) ? tx.PaymentMethod : dto.PaymentMethod.Trim();
            tx.EntryKind = entryKind;
            tx.PeriodMonth = dto.PeriodMonth?.Trim();
            tx.UnitQty = dto.UnitQty;
            tx.UnitRate = dto.UnitRate;
            tx.CreditAmount = credit;
            tx.DebitAmount = debit;
            tx.Notes = dto.Notes?.Trim();
            account.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Voucher updated.", id = tx.Id });
        }

        [HttpGet("monthly-due")]
        public async Task<IActionResult> GetMonthlyDueSheet([FromQuery] string? company, [FromQuery] int? buildingId)
        {
            var query = _context.FinanceAccounts
                .AsNoTracking()
                .Include(a => a.Building)
                .Include(a => a.Transactions)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(company))
            {
                query = query.Where(a => a.Company == company.Trim());
            }

            if (buildingId.HasValue)
            {
                query = query.Where(a => a.BuildingId == buildingId.Value ||
                    a.Transactions.Any(t => t.BuildingId == buildingId.Value));
            }

            var accounts = await query.OrderBy(a => a.AccountCode).ThenBy(a => a.AccountName).ToListAsync();

            object MapRow(FinanceAccount a)
            {
                var cr = a.Transactions.Sum(t => t.CreditAmount);
                var dr = a.Transactions.Sum(t => t.DebitAmount);
                return new
                {
                    a.Id,
                    a.AccountCode,
                    a.AccountName,
                    a.Category,
                    a.Company,
                    a.DesignationOrWork,
                    buildingName = a.Building?.Name,
                    totalCredit = cr,
                    totalDebit = dr,
                    balance = cr - dr
                };
            }

            var contractors = accounts.Where(a => a.Category == FinanceAccountCategories.Payable).Select(MapRow).ToList();
            var staff = accounts.Where(a => a.Category == FinanceAccountCategories.Salary).Select(MapRow).ToList();
            var profitShares = accounts.Where(a => a.Category == FinanceAccountCategories.InvestmentProfit).Select(MapRow).ToList();

            return Ok(new
            {
                contractors,
                staff,
                profitShares
            });
        }

        [HttpGet("report/csv")]
        public async Task<IActionResult> DownloadCsvReport(
            [FromQuery] string period = "all",
            [FromQuery] int? year = null,
            [FromQuery] int? month = null,
            [FromQuery] string? company = null,
            [FromQuery] string? category = null,
            [FromQuery] int? buildingId = null,
            [FromQuery] int? accountId = null)
        {
            var normalizedPeriod = (period ?? "all").Trim().ToLowerInvariant();
            var targetYear = year ?? DateTime.UtcNow.Year;
            var targetMonth = Math.Clamp(month ?? DateTime.UtcNow.Month, 1, 12);

            DateTime? rangeStart = null;
            DateTime? rangeEnd = null;
            if (normalizedPeriod == "monthly")
            {
                rangeStart = new DateTime(targetYear, targetMonth, 1, 0, 0, 0, DateTimeKind.Utc);
                rangeEnd = rangeStart.Value.AddMonths(1);
            }
            else if (normalizedPeriod == "yearly")
            {
                rangeStart = new DateTime(targetYear, 1, 1, 0, 0, 0, DateTimeKind.Utc);
                rangeEnd = rangeStart.Value.AddYears(1);
            }

            var query = _context.FinanceTransactions
                .AsNoTracking()
                .Include(t => t.Account)
                .Include(t => t.Building)
                .AsQueryable();

            if (accountId.HasValue)
            {
                query = query.Where(t => t.AccountId == accountId.Value);
            }
            if (!string.IsNullOrWhiteSpace(company))
            {
                query = query.Where(t => t.Account != null && t.Account.Company == company.Trim());
            }
            if (!string.IsNullOrWhiteSpace(category))
            {
                query = query.Where(t => t.Account != null && t.Account.Category == category.Trim());
            }
            if (buildingId.HasValue)
            {
                query = query.Where(t => t.BuildingId == buildingId.Value || (t.Account != null && t.Account.BuildingId == buildingId.Value));
            }
            if (rangeStart.HasValue)
            {
                query = query.Where(t => t.EntryDate >= rangeStart.Value && t.EntryDate < rangeEnd!.Value);
            }

            var rows = await query
                .OrderBy(t => t.Account != null ? t.Account.Category : "")
                .ThenBy(t => t.Account != null ? t.Account.AccountCode : "")
                .ThenBy(t => t.EntryDate)
                .ThenBy(t => t.Id)
                .ToListAsync();

            static string CsvEscape(string? val)
            {
                var s = val ?? "";
                if (s.Contains('"') || s.Contains(',') || s.Contains('\n') || s.Contains('\r'))
                {
                    return $"\"{s.Replace("\"", "\"\"")}\"";
                }
                return s;
            }

            var sb = new System.Text.StringBuilder();
            sb.AppendLine("Date,Voucher/Memo,Account Code,Party / Account Name,Category,Company,Project Site,Entry Kind,Period Month,Qty,Rate,Payment Method,Description,Credit (BDT),Debit (BDT),Notes");
            foreach (var t in rows)
            {
                sb.AppendLine(string.Join(",",
                    t.EntryDate.ToString("yyyy-MM-dd"),
                    CsvEscape(t.VoucherNo),
                    CsvEscape(t.Account?.AccountCode),
                    CsvEscape(t.Account?.AccountName),
                    CsvEscape(t.Account?.Category),
                    CsvEscape(t.Account?.Company),
                    CsvEscape(t.Building?.Name ?? t.Account?.Building?.Name),
                    CsvEscape(t.EntryKind),
                    CsvEscape(t.PeriodMonth),
                    t.UnitQty?.ToString("0.##") ?? "",
                    t.UnitRate?.ToString("0.##") ?? "",
                    CsvEscape(t.PaymentMethod),
                    CsvEscape(t.Description),
                    t.CreditAmount.ToString("0.00"),
                    t.DebitAmount.ToString("0.00"),
                    CsvEscape(t.Notes)));
            }

            var utf8WithBom = new System.Text.UTF8Encoding(encoderShouldEmitUTF8Identifier: true);
            var bytes = utf8WithBom.GetBytes(sb.ToString());
            var slug = accountId.HasValue ? $"ledger-account-{accountId}" : $"finance-{normalizedPeriod}";
            return File(bytes, "text/csv; charset=utf-8", $"{slug}.csv");
        }

        [HttpDelete("transactions/{id:int}")]
        public async Task<IActionResult> DeleteTransaction(int id)
        {
            var tx = await _context.FinanceTransactions.FindAsync(id);
            if (tx == null)
            {
                return NotFound(new { error = "Voucher entry not found." });
            }

            var account = await _context.FinanceAccounts.FindAsync(tx.AccountId);
            if (account != null)
            {
                account.UpdatedAt = DateTime.UtcNow;
            }

            _context.FinanceTransactions.Remove(tx);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Voucher deleted." });
        }

        [HttpGet("report/pdf")]
        public async Task<IActionResult> DownloadPdfReport(
            [FromQuery] string period = "all",
            [FromQuery] int? year = null,
            [FromQuery] int? month = null,
            [FromQuery] string? company = null,
            [FromQuery] string? category = null,
            [FromQuery] int? buildingId = null)
        {
            var normalizedPeriod = (period ?? "all").Trim().ToLowerInvariant();
            var targetYear = year ?? DateTime.UtcNow.Year;
            var targetMonth = Math.Clamp(month ?? DateTime.UtcNow.Month, 1, 12);

            DateTime? rangeStart = null;
            DateTime? rangeEnd = null;
            string periodLabel = "All Periods (Complete Cumulative Statement)";

            if (normalizedPeriod == "monthly")
            {
                rangeStart = new DateTime(targetYear, targetMonth, 1, 0, 0, 0, DateTimeKind.Utc);
                rangeEnd = rangeStart.Value.AddMonths(1);
                periodLabel = $"Monthly Statement — {rangeStart.Value:MMMM yyyy}";
            }
            else if (normalizedPeriod == "yearly")
            {
                rangeStart = new DateTime(targetYear, 1, 1, 0, 0, 0, DateTimeKind.Utc);
                rangeEnd = rangeStart.Value.AddYears(1);
                periodLabel = $"Annual Statement — FY / Year {targetYear}";
            }

            var accountsQuery = _context.FinanceAccounts
                .AsNoTracking()
                .Include(a => a.Building)
                .Include(a => a.Transactions)
                    .ThenInclude(t => t.Building)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(company))
            {
                accountsQuery = accountsQuery.Where(a => a.Company == company.Trim());
            }

            if (!string.IsNullOrWhiteSpace(category))
            {
                accountsQuery = accountsQuery.Where(a => a.Category == category.Trim());
            }

            if (buildingId.HasValue)
            {
                accountsQuery = accountsQuery.Where(a => a.BuildingId == buildingId.Value ||
                    a.Transactions.Any(t => t.BuildingId == buildingId.Value));
            }

            var accounts = await accountsQuery
                .OrderBy(a => a.Category)
                .ThenBy(a => a.AccountCode)
                .ToListAsync();

            bool TxInPeriod(FinanceTransaction t) =>
                (!rangeStart.HasValue || (t.EntryDate >= rangeStart.Value && t.EntryDate < rangeEnd!.Value)) &&
                (!buildingId.HasValue || t.BuildingId == buildingId.Value ||
                 accounts.FirstOrDefault(a => a.Id == t.AccountId)?.BuildingId == buildingId.Value);

            var categoryRows = FinanceAccountCategories.All
                .Where(c => string.IsNullOrWhiteSpace(category) || c == category.Trim())
                .Select(cat =>
                {
                    var catAccounts = accounts.Where(a => a.Category == cat).ToList();
                    var txs = catAccounts.SelectMany(a => a.Transactions).Where(TxInPeriod).ToList();
                    var cr = txs.Sum(t => t.CreditAmount);
                    var dr = txs.Sum(t => t.DebitAmount);
                    return new FinanceReportCategoryRow(cat, catAccounts.Count, cr, dr, cr - dr);
                })
                .ToList();

            var projectRows = accounts
                .SelectMany(a => a.Transactions.Where(TxInPeriod).Select(t => new { Account = a, Tx = t }))
                .Where(x => x.Tx.BuildingId.HasValue || x.Account.BuildingId.HasValue)
                .GroupBy(x => x.Tx.BuildingId ?? x.Account.BuildingId!.Value)
                .Select(g =>
                {
                    var name = g.First().Tx.Building?.Name ?? g.First().Account.Building?.Name ?? $"Site #{g.Key}";
                    var billed = g.Where(x => x.Account.Category == FinanceAccountCategories.Payable).Sum(x => x.Tx.CreditAmount);
                    var paid = g.Where(x => x.Account.Category == FinanceAccountCategories.Payable).Sum(x => x.Tx.DebitAmount);
                    var sal = g.Where(x => x.Account.Category == FinanceAccountCategories.Salary).Sum(x => x.Tx.DebitAmount);
                    return new FinanceReportProjectRow(name, billed, paid, billed - paid, sal, g.Count());
                })
                .OrderByDescending(p => p.PayableBilled + p.PayablePaid)
                .ToList();

            var accountRows = accounts
                .Select(a =>
                {
                    var txs = a.Transactions.Where(TxInPeriod).ToList();
                    var cr = txs.Sum(t => t.CreditAmount);
                    var dr = txs.Sum(t => t.DebitAmount);
                    return new
                    {
                        HasPeriodTx = txs.Count > 0,
                        Row = new FinanceReportAccountRow(
                            a.AccountCode,
                            a.AccountName,
                            a.Category,
                            a.Building?.Name ?? a.Company,
                            cr,
                            dr,
                            cr - dr)
                    };
                })
                .Where(x => !rangeStart.HasValue || x.HasPeriodTx)
                .Select(x => x.Row)
                .ToList();

            var voucherRows = accounts
                .SelectMany(a => a.Transactions.Where(TxInPeriod).Select(t => new { Account = a, Tx = t }))
                .OrderByDescending(x => x.Tx.EntryDate)
                .ThenByDescending(x => x.Tx.Id)
                .Select(x => new FinanceReportVoucherRow(
                    x.Tx.EntryDate,
                    string.IsNullOrWhiteSpace(x.Tx.VoucherNo) ? "-" : x.Tx.VoucherNo,
                    x.Account.AccountName,
                    x.Tx.Description,
                    x.Tx.PaymentMethod,
                    x.Tx.CreditAmount,
                    x.Tx.DebitAmount))
                .ToList();

            var filters = new List<string>();
            if (!string.IsNullOrWhiteSpace(company)) filters.Add(company);
            if (!string.IsNullOrWhiteSpace(category)) filters.Add(category);
            if (buildingId.HasValue)
            {
                var siteName = accounts.Select(a => a.Building?.Name).FirstOrDefault(n => !string.IsNullOrEmpty(n)) ?? $"Site #{buildingId}";
                filters.Add(siteName);
            }

            var pdfBytes = _pdfReportService.BuildFinanceReport(new FinanceReportPdfModel
            {
                PeriodLabel = periodLabel,
                FilterSummary = filters.Count > 0 ? string.Join(" • ", filters) : "All Companies & Sites",
                Categories = categoryRows,
                ProjectBreakdown = projectRows,
                Accounts = accountRows,
                Vouchers = voucherRows
            });

            var fileSlug = normalizedPeriod switch
            {
                "monthly" => $"finance-monthly-{targetYear}-{targetMonth:D2}",
                "yearly" => $"finance-yearly-{targetYear}",
                _ => "finance-all-periods"
            };
            return File(pdfBytes, "application/pdf", $"{fileSlug}.pdf");
        }

        private IActionResult? NormalizeAndValidateVoucherAmounts(
            FinanceTransactionUpsertDto dto,
            string category,
            out decimal credit,
            out decimal debit,
            out string entryKind)
        {
            credit = dto.CreditAmount;
            debit = dto.DebitAmount;
            entryKind = ResolveEntryKind(category, dto.EntryKind, credit, debit);

            if ((dto.UnitQty ?? 0m) < 0m || (dto.UnitRate ?? 0m) < 0m)
            {
                return BadRequest(new { error = "Quantity and unit rate cannot be negative." });
            }

            if (dto.UnitQty is > 0m && dto.UnitRate is > 0m && credit == 0m && debit == 0m)
            {
                credit = Math.Round(dto.UnitQty.Value * dto.UnitRate.Value, 2);
                entryKind = ResolveEntryKind(category, dto.EntryKind, credit, debit);
            }

            if (credit < 0m || debit < 0m)
            {
                return BadRequest(new { error = "Amounts cannot be negative." });
            }

            if (credit == 0m && debit == 0m)
            {
                return BadRequest(new { error = "Enter either a Credit (Bill/Accrual) or Debit (Payment/Settlement) amount." });
            }

            return null;
        }

        private static string ResolveEntryKind(string category, string? requestedKind, decimal credit, decimal debit)
        {
            if (!string.IsNullOrWhiteSpace(requestedKind))
            {
                return requestedKind.Trim();
            }

            return category switch
            {
                FinanceAccountCategories.Investment => credit >= debit ? "Investment" : "Withdrawal",
                FinanceAccountCategories.InvestmentProfit => credit >= debit ? "Profit" : "Cash",
                FinanceAccountCategories.Salary => credit >= debit ? "Salary" : "Cash",
                FinanceAccountCategories.DirectorCapital => "Capital",
                FinanceAccountCategories.DirectorBonus => "Bonus",
                FinanceAccountCategories.Receivable => credit >= debit ? "Receivable" : "Collection",
                _ => credit >= debit ? "Bill" : "Cash"
            };
        }

        private async Task<string> GenerateNextCodeAsync(string category, string company)
        {
            var prefix = category switch
            {
                FinanceAccountCategories.Payable => "PAY",
                FinanceAccountCategories.Investment => "INV",
                FinanceAccountCategories.InvestmentProfit => "PRF",
                FinanceAccountCategories.DirectorCapital => "DC",
                FinanceAccountCategories.DirectorBonus => "DB",
                FinanceAccountCategories.Salary => "SAL",
                FinanceAccountCategories.Receivable => "RCV",
                _ => "ACC"
            };
            var count = await _context.FinanceAccounts.CountAsync(a => a.Category == category && a.Company == company);
            return $"{prefix}-{count + 1:D2}";
        }
    }

    public class FinanceAccountUpsertDto
    {
        [StringLength(30)]
        public string? AccountCode { get; set; }

        [Required]
        [StringLength(160)]
        public string AccountName { get; set; } = string.Empty;

        [Required]
        [StringLength(40)]
        public string Category { get; set; } = FinanceAccountCategories.Payable;

        [StringLength(80)]
        public string Company { get; set; } = FinanceCompanies.RecentLivingLtd;

        public int? BuildingId { get; set; }

        [StringLength(140)]
        public string? DesignationOrWork { get; set; }

        [StringLength(40)]
        public string? Phone { get; set; }

        [StringLength(60)]
        public string? FiscalPeriod { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }

        public bool IsActive { get; set; } = true;

        public decimal? OpeningCredit { get; set; }
        public decimal? OpeningDebit { get; set; }
    }

    public class FinanceTransactionUpsertDto
    {
        [Required]
        public int AccountId { get; set; }

        public int? BuildingId { get; set; }

        public DateTime? EntryDate { get; set; }

        [StringLength(40)]
        public string? VoucherNo { get; set; }

        [Required]
        [StringLength(300)]
        public string Description { get; set; } = string.Empty;

        [StringLength(40)]
        public string? PaymentMethod { get; set; }

        public decimal CreditAmount { get; set; }
        public decimal DebitAmount { get; set; }

        [StringLength(40)]
        public string? EntryKind { get; set; }

        [StringLength(30)]
        public string? PeriodMonth { get; set; }

        public decimal? UnitQty { get; set; }
        public decimal? UnitRate { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }
    }
}
