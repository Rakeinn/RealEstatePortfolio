using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RealEstatePortfolio.Models.Entities
{
    public static class FinanceAccountCategories
    {
        public const string Payable = "Payable";
        public const string Investment = "Investment";
        public const string InvestmentProfit = "InvestmentProfit";
        public const string DirectorCapital = "DirectorCapital";
        public const string DirectorBonus = "DirectorBonus";
        public const string Salary = "Salary";
        public const string Receivable = "Receivable";

        public static readonly string[] All =
        {
            Payable,
            Investment,
            InvestmentProfit,
            DirectorCapital,
            DirectorBonus,
            Salary,
            Receivable
        };
    }

    public static class FinanceCompanies
    {
        public const string RecentLivingLtd = "Recent Living Ltd";
        public const string RecentPropertiesLtd = "Recent Properties Ltd";

        public static readonly string[] All =
        {
            RecentLivingLtd,
            RecentPropertiesLtd
        };
    }

    /// <summary>
    /// Represents a subsidiary ledger account (contractor/supplier payable, investor principal,
    /// investor profit share, director share capital, staff salary, or client receivable).
    /// </summary>
    public class FinanceAccount
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [StringLength(30)]
        public string AccountCode { get; set; } = string.Empty;

        [Required]
        [StringLength(160)]
        public string AccountName { get; set; } = string.Empty;

        [Required]
        [StringLength(40)]
        public string Category { get; set; } = FinanceAccountCategories.Payable;

        [Required]
        [StringLength(80)]
        public string Company { get; set; } = FinanceCompanies.RecentLivingLtd;

        public int? BuildingId { get; set; }

        [ForeignKey(nameof(BuildingId))]
        public virtual Building? Building { get; set; }

        [StringLength(140)]
        public string? DesignationOrWork { get; set; }

        [StringLength(40)]
        public string? Phone { get; set; }

        [StringLength(60)]
        public string FiscalPeriod { get; set; } = "2024-2025";

        [StringLength(500)]
        public string? Notes { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public virtual ICollection<FinanceTransaction> Transactions { get; set; } = new List<FinanceTransaction>();
    }
}
