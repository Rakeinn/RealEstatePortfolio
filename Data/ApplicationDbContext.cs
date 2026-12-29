using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using RealEstatePortfolio.Models.Entities;

namespace RealEstatePortfolio.Data
{
    public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Building> Buildings => Set<Building>();
        public DbSet<BuildingImage> BuildingImages => Set<BuildingImage>();
        public DbSet<ContactLead> ContactLeads => Set<ContactLead>();
        public DbSet<PageContent> PageContents => Set<PageContent>();
        public DbSet<Review> Reviews => Set<Review>();
        public DbSet<FlatUnit> FlatUnits => Set<FlatUnit>();
        public DbSet<BuildingMaterial> BuildingMaterials => Set<BuildingMaterial>();
        public DbSet<FinanceAccount> FinanceAccounts => Set<FinanceAccount>();
        public DbSet<FinanceTransaction> FinanceTransactions => Set<FinanceTransaction>();

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // Building configuration
            builder.Entity<Building>(entity =>
            {
                entity.HasIndex(b => b.Slug).IsUnique();
                entity.Property(b => b.Name).IsRequired().HasMaxLength(150);
                entity.Property(b => b.Slug).IsRequired().HasMaxLength(150);
                entity.Property(b => b.SeoTitle).HasMaxLength(65);
                entity.Property(b => b.SeoDescription).HasMaxLength(160);
                entity.Property(b => b.PriceStartingFrom).HasColumnType("decimal(18,2)");

                entity.HasMany(b => b.Images)
                      .WithOne(i => i.Building)
                      .HasForeignKey(i => i.BuildingId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasMany(b => b.Reviews)
                      .WithOne(r => r.Building)
                      .HasForeignKey(r => r.BuildingId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // BuildingImage configuration
            builder.Entity<BuildingImage>(entity =>
            {
                entity.HasIndex(i => new { i.BuildingId, i.DisplayOrder });
            });

            // ContactLead configuration
            builder.Entity<ContactLead>(entity =>
            {
                entity.HasIndex(l => l.SubmittedAt);
                entity.HasIndex(l => l.IsRead);
            });

            // PageContent configuration
            builder.Entity<PageContent>(entity =>
            {
                entity.HasIndex(c => new { c.PageName, c.SectionKey }).IsUnique();
            });

            // FlatUnit configuration
            builder.Entity<FlatUnit>(entity =>
            {
                entity.HasIndex(f => new { f.BuildingId, f.UnitNumber });
                entity.HasIndex(f => f.AvailabilityStatus);
                entity.HasOne(f => f.Building)
                      .WithMany(b => b.Flats)
                      .HasForeignKey(f => f.BuildingId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // BuildingMaterial configuration
            builder.Entity<BuildingMaterial>(entity =>
            {
                entity.HasIndex(m => m.Category);
                entity.Property(m => m.QuantityInStock).HasColumnType("decimal(18,2)");
                entity.Property(m => m.ReorderLevel).HasColumnType("decimal(18,2)");
                entity.HasOne(m => m.Building)
                      .WithMany(b => b.Materials)
                      .HasForeignKey(m => m.BuildingId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // FinanceAccount configuration
            builder.Entity<FinanceAccount>(entity =>
            {
                entity.HasIndex(a => a.Category);
                entity.HasIndex(a => a.Company);
                entity.HasIndex(a => new { a.AccountCode, a.Category, a.Company }).IsUnique();
                entity.HasOne(a => a.Building)
                      .WithMany()
                      .HasForeignKey(a => a.BuildingId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // FinanceTransaction configuration
            builder.Entity<FinanceTransaction>(entity =>
            {
                entity.HasIndex(t => t.EntryDate);
                entity.HasIndex(t => t.VoucherNo);
                entity.Property(t => t.CreditAmount).HasColumnType("decimal(18,2)");
                entity.Property(t => t.DebitAmount).HasColumnType("decimal(18,2)");
                entity.Property(t => t.UnitQty).HasColumnType("decimal(18,2)");
                entity.Property(t => t.UnitRate).HasColumnType("decimal(18,2)");
                entity.HasOne(t => t.Account)
                      .WithMany(a => a.Transactions)
                      .HasForeignKey(t => t.AccountId)
                      .OnDelete(DeleteBehavior.Cascade);
                entity.HasOne(t => t.Building)
                      .WithMany()
                      .HasForeignKey(t => t.BuildingId)
                      .OnDelete(DeleteBehavior.NoAction);
            });
        }
    }
}
