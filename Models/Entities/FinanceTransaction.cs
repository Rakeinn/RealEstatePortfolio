using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RealEstatePortfolio.Models.Entities
{
    public static class FinancePaymentMethods
    {
        public const string Cash = "Cash";
        public const string BankTransfer = "Bank Transfer";
        public const string Cheque = "Cheque";
        public const string JournalBill = "Journal / Bill";
        public const string Adjustment = "Adjustment";

        public static readonly string[] All =
        {
            Cash,
            BankTransfer,
            Cheque,
            JournalBill,
            Adjustment
        };
    }

    /// <summary>
    /// Represents a single ledger voucher entry under a <see cref="FinanceAccount"/>.
    /// Balance convention matches the company workbooks: CreditAmount increases payable/capital/profit owed,
    /// DebitAmount records payment/withdrawal/settlement; running balance = Sum(CreditAmount - DebitAmount).
    /// </summary>
    public class FinanceTransaction
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int AccountId { get; set; }

        [ForeignKey(nameof(AccountId))]
        public virtual FinanceAccount? Account { get; set; }

        public int? BuildingId { get; set; }

        [ForeignKey(nameof(BuildingId))]
        public virtual Building? Building { get; set; }

        public DateTime EntryDate { get; set; } = DateTime.UtcNow;

        [StringLength(40)]
        public string VoucherNo { get; set; } = string.Empty;

        [Required]
        [StringLength(300)]
        public string Description { get; set; } = string.Empty;

        [Required]
        [StringLength(40)]
        public string PaymentMethod { get; set; } = FinancePaymentMethods.Cash;

        public decimal CreditAmount { get; set; }

        public decimal DebitAmount { get; set; }

        /// <summary>
        /// Workbook classification such as Bill, Cash, Advance, Investment, Withdrawal, Salary, Profit, Bonus, Opening, Receivable.
        /// </summary>
        [StringLength(40)]
        public string? EntryKind { get; set; }

        /// <summary>
        /// Accounting month label (e.g. January..December) for Salary and Investment Profit schedules.
        /// </summary>
        [StringLength(30)]
        public string? PeriodMonth { get; set; }

        public decimal? UnitQty { get; set; }

        public decimal? UnitRate { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
