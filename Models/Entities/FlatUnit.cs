using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RealEstatePortfolio.Models.Entities
{
    public static class FlatAvailabilityStatuses
    {
        public const string Available = "Available";
        public const string Reserved = "Reserved";
        public const string Sold = "Sold";
        public const string Landowner = "Landowner";

        public static readonly string[] All = { Available, Reserved, Sold, Landowner };
    }

    public class FlatUnit
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int BuildingId { get; set; }

        [ForeignKey(nameof(BuildingId))]
        public virtual Building? Building { get; set; }

        [Required]
        [StringLength(40)]
        public string UnitNumber { get; set; } = string.Empty;

        [Required]
        [StringLength(40)]
        public string FloorLabel { get; set; } = string.Empty;

        [StringLength(40)]
        public string UnitType { get; set; } = "Residential"; // Residential, Commercial, Mix

        public int? AreaSqFt { get; set; }
        public int? Bedrooms { get; set; }
        public int? Bathrooms { get; set; }
        public int? Balconies { get; set; }

        [StringLength(50)]
        public string? Facing { get; set; }

        [Required]
        [StringLength(30)]
        public string AvailabilityStatus { get; set; } = FlatAvailabilityStatuses.Available;

        [StringLength(120)]
        public string? AllotteeName { get; set; }

        [StringLength(40)]
        public string? AllotteePhone { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
