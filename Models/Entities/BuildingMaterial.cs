using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RealEstatePortfolio.Models.Entities
{
    public class BuildingMaterial
    {
        [Key]
        public int Id { get; set; }

        public int? BuildingId { get; set; }

        [ForeignKey(nameof(BuildingId))]
        public virtual Building? Building { get; set; }

        [Required]
        [StringLength(120)]
        public string MaterialName { get; set; } = string.Empty;

        [Required]
        [StringLength(60)]
        public string Category { get; set; } = "General";

        [Required]
        [StringLength(30)]
        public string Unit { get; set; } = "Units";

        public decimal QuantityInStock { get; set; }

        public decimal ReorderLevel { get; set; }

        [StringLength(120)]
        public string? SupplierName { get; set; }

        [StringLength(120)]
        public string? StorageLocation { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }

        public DateTime LastUpdatedAt { get; set; } = DateTime.UtcNow;

        [NotMapped]
        public bool IsLowStock => QuantityInStock <= ReorderLevel;
    }
}
