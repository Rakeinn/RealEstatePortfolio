using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Services;
using System.ComponentModel.DataAnnotations;

namespace RealEstatePortfolio.Controllers.Api
{
    [ApiController]
    [Route("api/admin/inventory")]
    [Authorize(Roles = "Admin,Editor")]
    public class InventoryApiController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IPdfReportService _pdfReportService;

        public InventoryApiController(ApplicationDbContext db, IPdfReportService? pdfReportService = null)
        {
            _db = db;
            _pdfReportService = pdfReportService ?? new PdfReportService();
        }

        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary()
        {
            var buildings = await _db.Buildings
                .AsNoTracking()
                .OrderByDescending(b => b.CreatedAt)
                .Select(b => new
                {
                    b.Id,
                    b.Name,
                    b.Slug,
                    StatusText = b.Status.ToString(),
                    b.PropertyType,
                    b.SisterConcern,
                    b.Storied,
                    b.LandSize,
                    b.TotalUnits,
                    FlatCount = b.Flats.Count,
                    AvailableFlats = b.Flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Available),
                    ReservedFlats = b.Flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Reserved),
                    SoldFlats = b.Flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Sold),
                    LandownerFlats = b.Flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Landowner),
                    MaterialCount = b.Materials.Count,
                    LowStockMaterials = b.Materials.Count(m => m.QuantityInStock <= m.ReorderLevel)
                })
                .ToListAsync();

            var flats = await _db.FlatUnits.AsNoTracking().ToListAsync();
            var materials = await _db.BuildingMaterials.AsNoTracking().Include(m => m.Building).ToListAsync();

            var lowStockItems = materials
                .Where(m => m.QuantityInStock <= m.ReorderLevel)
                .OrderBy(m => m.QuantityInStock - m.ReorderLevel)
                .Select(m => new
                {
                    id = m.Id,
                    materialName = m.MaterialName,
                    category = m.Category,
                    unit = m.Unit,
                    quantityInStock = m.QuantityInStock,
                    reorderLevel = m.ReorderLevel,
                    buildingName = m.Building?.Name ?? "Central Warehouse"
                })
                .ToList();

            return Ok(new
            {
                buildingsSummary = new
                {
                    total = buildings.Count,
                    completed = buildings.Count(b => b.StatusText == "Completed"),
                    ongoing = buildings.Count(b => b.StatusText == "Ongoing"),
                    upcoming = buildings.Count(b => b.StatusText == "Upcoming"),
                    items = buildings
                },
                flatsSummary = new
                {
                    total = flats.Count,
                    available = flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Available),
                    reserved = flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Reserved),
                    sold = flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Sold),
                    landowner = flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Landowner),
                    totalSqFt = flats.Sum(f => f.AreaSqFt ?? 0)
                },
                materialsSummary = new
                {
                    total = materials.Count,
                    lowStockCount = lowStockItems.Count,
                    outOfStockCount = materials.Count(m => m.QuantityInStock <= 0),
                    categoriesCount = materials.Select(m => m.Category).Distinct(StringComparer.OrdinalIgnoreCase).Count(),
                    lowStockItems
                }
            });
        }

        // ==================== FLATS INVENTORY ====================

        [HttpGet("flats")]
        public async Task<IActionResult> GetFlats(
            [FromQuery] int? buildingId,
            [FromQuery] string? status,
            [FromQuery] string? search)
        {
            var query = _db.FlatUnits
                .AsNoTracking()
                .Include(f => f.Building)
                .AsQueryable();

            if (buildingId.HasValue && buildingId.Value > 0)
                query = query.Where(f => f.BuildingId == buildingId.Value);

            if (!string.IsNullOrWhiteSpace(status))
            {
                var st = status.Trim().ToLower();
                query = query.Where(f => f.AvailabilityStatus.ToLower() == st);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var q = search.Trim().ToLower();
                query = query.Where(f =>
                    f.UnitNumber.ToLower().Contains(q) ||
                    f.FloorLabel.ToLower().Contains(q) ||
                    (f.AllotteeName != null && f.AllotteeName.ToLower().Contains(q)) ||
                    (f.Building != null && f.Building.Name.ToLower().Contains(q)));
            }

            var list = await query
                .OrderBy(f => f.Building != null ? f.Building.Name : string.Empty)
                .ThenBy(f => f.FloorLabel)
                .ThenBy(f => f.UnitNumber)
                .Select(f => new
                {
                    id = f.Id,
                    buildingId = f.BuildingId,
                    buildingName = f.Building != null ? f.Building.Name : "Unassigned",
                    buildingSlug = f.Building != null ? f.Building.Slug : "",
                    unitNumber = f.UnitNumber,
                    floorLabel = f.FloorLabel,
                    unitType = f.UnitType,
                    areaSqFt = f.AreaSqFt,
                    bedrooms = f.Bedrooms,
                    bathrooms = f.Bathrooms,
                    balconies = f.Balconies,
                    facing = f.Facing,
                    availabilityStatus = f.AvailabilityStatus,
                    allotteeName = f.AllotteeName,
                    allotteePhone = f.AllotteePhone,
                    notes = f.Notes,
                    updatedAt = f.UpdatedAt
                })
                .ToListAsync();

            return Ok(new { count = list.Count, flats = list });
        }

        [HttpPost("flats")]
        public async Task<IActionResult> CreateFlat([FromBody] FlatUnitDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var buildingExists = await _db.Buildings.AnyAsync(b => b.Id == dto.BuildingId);
            if (!buildingExists)
                return BadRequest(new { message = "Selected building was not found." });

            var normalizedStatus = NormalizeFlatStatus(dto.AvailabilityStatus);
            var flat = new FlatUnit
            {
                BuildingId = dto.BuildingId,
                UnitNumber = dto.UnitNumber.Trim(),
                FloorLabel = dto.FloorLabel.Trim(),
                UnitType = string.IsNullOrWhiteSpace(dto.UnitType) ? "Residential" : dto.UnitType.Trim(),
                AreaSqFt = dto.AreaSqFt,
                Bedrooms = dto.Bedrooms,
                Bathrooms = dto.Bathrooms,
                Balconies = dto.Balconies,
                Facing = dto.Facing?.Trim(),
                AvailabilityStatus = normalizedStatus,
                AllotteeName = dto.AllotteeName?.Trim(),
                AllotteePhone = dto.AllotteePhone?.Trim(),
                Notes = dto.Notes?.Trim(),
                UpdatedAt = DateTime.UtcNow
            };

            _db.FlatUnits.Add(flat);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, id = flat.Id });
        }

        [HttpPost("flats/bulk")]
        public async Task<IActionResult> BulkCreateFlats([FromBody] FlatBulkCreateDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            if (!await _db.Buildings.AnyAsync(b => b.Id == dto.BuildingId))
                return BadRequest(new { message = "Selected building was not found." });

            if (dto.FloorStart < 0 || dto.FloorEnd < dto.FloorStart || dto.FloorEnd > 35)
                return BadRequest(new { message = "Floor range must be between 0 and 35." });

            var prefixes = (dto.UnitPrefixes ?? new List<string>())
                .Select(p => (p ?? "").Trim().ToUpperInvariant())
                .Where(p => !string.IsNullOrEmpty(p))
                .Distinct()
                .Take(12)
                .ToList();

            if (prefixes.Count == 0)
                return BadRequest(new { message = "Enter at least one unit prefix (e.g. A, B)." });

            var landownerSet = (dto.LandownerPrefixes ?? new List<string>())
                .Select(p => (p ?? "").Trim().ToUpperInvariant())
                .Where(p => !string.IsNullOrEmpty(p))
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var existingUnits = (await _db.FlatUnits
                .AsNoTracking()
                .Where(f => f.BuildingId == dto.BuildingId)
                .Select(f => f.UnitNumber)
                .ToListAsync())
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            static string FormatFloorLabel(int floor) => floor switch
            {
                0 => "Ground Floor",
                1 => "1st Floor",
                2 => "2nd Floor",
                3 => "3rd Floor",
                _ => $"{floor}th Floor"
            };

            var toAdd = new List<FlatUnit>();
            var skipped = 0;

            for (int floor = dto.FloorStart; floor <= dto.FloorEnd; floor++)
            {
                var floorTag = floor == 0 ? "G" : floor.ToString();
                var floorLabel = FormatFloorLabel(floor);

                foreach (var prefix in prefixes)
                {
                    var unitNo = $"{prefix}-{floorTag}";
                    if (existingUnits.Contains(unitNo))
                    {
                        skipped++;
                        continue;
                    }

                    existingUnits.Add(unitNo);
                    var status = landownerSet.Contains(prefix)
                        ? FlatAvailabilityStatuses.Landowner
                        : NormalizeFlatStatus(dto.DefaultStatus);

                    toAdd.Add(new FlatUnit
                    {
                        BuildingId = dto.BuildingId,
                        UnitNumber = unitNo,
                        FloorLabel = floorLabel,
                        UnitType = string.IsNullOrWhiteSpace(dto.UnitType) ? "Residential" : dto.UnitType.Trim(),
                        AreaSqFt = dto.AreaSqFt,
                        Bedrooms = dto.Bedrooms,
                        Bathrooms = dto.Bathrooms,
                        Balconies = dto.Balconies,
                        Facing = dto.Facing?.Trim(),
                        AvailabilityStatus = status,
                        UpdatedAt = DateTime.UtcNow
                    });
                }
            }

            if (toAdd.Count > 0)
            {
                _db.FlatUnits.AddRange(toAdd);
                await _db.SaveChangesAsync();
            }

            return Ok(new
            {
                success = true,
                createdCount = toAdd.Count,
                skippedCount = skipped,
                message = $"Generated {toAdd.Count} flat unit(s)" + (skipped > 0 ? $" ({skipped} existing skipped)." : ".")
            });
        }

        [HttpPut("flats/{id:int}")]
        public async Task<IActionResult> UpdateFlat(int id, [FromBody] FlatUnitDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var flat = await _db.FlatUnits.FirstOrDefaultAsync(f => f.Id == id);
            if (flat == null) return NotFound(new { message = "Flat unit not found." });

            var buildingExists = await _db.Buildings.AnyAsync(b => b.Id == dto.BuildingId);
            if (!buildingExists)
                return BadRequest(new { message = "Selected building was not found." });

            flat.BuildingId = dto.BuildingId;
            flat.UnitNumber = dto.UnitNumber.Trim();
            flat.FloorLabel = dto.FloorLabel.Trim();
            flat.UnitType = string.IsNullOrWhiteSpace(dto.UnitType) ? "Residential" : dto.UnitType.Trim();
            flat.AreaSqFt = dto.AreaSqFt;
            flat.Bedrooms = dto.Bedrooms;
            flat.Bathrooms = dto.Bathrooms;
            flat.Balconies = dto.Balconies;
            flat.Facing = dto.Facing?.Trim();
            flat.AvailabilityStatus = NormalizeFlatStatus(dto.AvailabilityStatus);
            flat.AllotteeName = dto.AllotteeName?.Trim();
            flat.AllotteePhone = dto.AllotteePhone?.Trim();
            flat.Notes = dto.Notes?.Trim();
            flat.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            return Ok(new { success = true, id = flat.Id });
        }

        [HttpPatch("flats/{id:int}/status")]
        public async Task<IActionResult> UpdateFlatStatus(int id, [FromBody] FlatStatusPatchDto dto)
        {
            var flat = await _db.FlatUnits.FirstOrDefaultAsync(f => f.Id == id);
            if (flat == null) return NotFound(new { message = "Flat unit not found." });

            flat.AvailabilityStatus = NormalizeFlatStatus(dto.AvailabilityStatus);
            if (dto.AllotteeName != null)
                flat.AllotteeName = dto.AllotteeName.Trim();
            flat.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            return Ok(new { success = true, id = flat.Id, availabilityStatus = flat.AvailabilityStatus });
        }

        [HttpDelete("flats/{id:int}")]
        public async Task<IActionResult> DeleteFlat(int id)
        {
            var flat = await _db.FlatUnits.FirstOrDefaultAsync(f => f.Id == id);
            if (flat == null) return NotFound();

            _db.FlatUnits.Remove(flat);
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        // ==================== BUILDING MATERIALS INVENTORY ====================

        [HttpGet("materials")]
        public async Task<IActionResult> GetMaterials(
            [FromQuery] int? buildingId,
            [FromQuery] string? category,
            [FromQuery] bool lowStockOnly = false,
            [FromQuery] string? search = null)
        {
            var query = _db.BuildingMaterials
                .AsNoTracking()
                .Include(m => m.Building)
                .AsQueryable();

            if (buildingId.HasValue)
            {
                if (buildingId.Value == 0)
                    query = query.Where(m => m.BuildingId == null);
                else if (buildingId.Value > 0)
                    query = query.Where(m => m.BuildingId == buildingId.Value);
            }

            if (!string.IsNullOrWhiteSpace(category))
            {
                var cat = category.Trim().ToLower();
                query = query.Where(m => m.Category.ToLower() == cat);
            }

            if (lowStockOnly)
            {
                query = query.Where(m => m.QuantityInStock <= m.ReorderLevel);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var q = search.Trim().ToLower();
                query = query.Where(m =>
                    m.MaterialName.ToLower().Contains(q) ||
                    m.Category.ToLower().Contains(q) ||
                    (m.SupplierName != null && m.SupplierName.ToLower().Contains(q)) ||
                    (m.StorageLocation != null && m.StorageLocation.ToLower().Contains(q)) ||
                    (m.Building != null && m.Building.Name.ToLower().Contains(q)));
            }

            var list = await query
                .OrderBy(m => m.QuantityInStock <= m.ReorderLevel ? 0 : 1)
                .ThenBy(m => m.MaterialName)
                .Select(m => new
                {
                    id = m.Id,
                    buildingId = m.BuildingId,
                    buildingName = m.Building != null ? m.Building.Name : "Central Warehouse",
                    materialName = m.MaterialName,
                    category = m.Category,
                    unit = m.Unit,
                    quantityInStock = m.QuantityInStock,
                    reorderLevel = m.ReorderLevel,
                    isLowStock = m.QuantityInStock <= m.ReorderLevel,
                    supplierName = m.SupplierName,
                    storageLocation = m.StorageLocation,
                    notes = m.Notes,
                    lastUpdatedAt = m.LastUpdatedAt
                })
                .ToListAsync();

            var categories = await _db.BuildingMaterials
                .AsNoTracking()
                .Select(m => m.Category)
                .Distinct()
                .OrderBy(c => c)
                .ToListAsync();

            return Ok(new { count = list.Count, materials = list, categories });
        }

        [HttpPost("materials")]
        public async Task<IActionResult> CreateMaterial([FromBody] BuildingMaterialDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            int? targetBuildingId = dto.BuildingId is > 0 ? dto.BuildingId : null;
            if (targetBuildingId.HasValue && !await _db.Buildings.AnyAsync(b => b.Id == targetBuildingId.Value))
                return BadRequest(new { message = "Selected building site was not found." });

            var material = new BuildingMaterial
            {
                BuildingId = targetBuildingId,
                MaterialName = dto.MaterialName.Trim(),
                Category = string.IsNullOrWhiteSpace(dto.Category) ? "General" : dto.Category.Trim(),
                Unit = string.IsNullOrWhiteSpace(dto.Unit) ? "Units" : dto.Unit.Trim(),
                QuantityInStock = Math.Max(0, dto.QuantityInStock),
                ReorderLevel = Math.Max(0, dto.ReorderLevel),
                SupplierName = dto.SupplierName?.Trim(),
                StorageLocation = dto.StorageLocation?.Trim(),
                Notes = dto.Notes?.Trim(),
                LastUpdatedAt = DateTime.UtcNow
            };

            _db.BuildingMaterials.Add(material);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, id = material.Id });
        }

        [HttpPut("materials/{id:int}")]
        public async Task<IActionResult> UpdateMaterial(int id, [FromBody] BuildingMaterialDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var material = await _db.BuildingMaterials.FirstOrDefaultAsync(m => m.Id == id);
            if (material == null) return NotFound(new { message = "Material item not found." });

            int? targetBuildingId = dto.BuildingId is > 0 ? dto.BuildingId : null;
            if (targetBuildingId.HasValue && !await _db.Buildings.AnyAsync(b => b.Id == targetBuildingId.Value))
                return BadRequest(new { message = "Selected building site was not found." });

            material.BuildingId = targetBuildingId;
            material.MaterialName = dto.MaterialName.Trim();
            material.Category = string.IsNullOrWhiteSpace(dto.Category) ? "General" : dto.Category.Trim();
            material.Unit = string.IsNullOrWhiteSpace(dto.Unit) ? "Units" : dto.Unit.Trim();
            material.QuantityInStock = Math.Max(0, dto.QuantityInStock);
            material.ReorderLevel = Math.Max(0, dto.ReorderLevel);
            material.SupplierName = dto.SupplierName?.Trim();
            material.StorageLocation = dto.StorageLocation?.Trim();
            material.Notes = dto.Notes?.Trim();
            material.LastUpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            return Ok(new { success = true, id = material.Id });
        }

        [HttpPost("materials/{id:int}/adjust")]
        public async Task<IActionResult> AdjustMaterialStock(int id, [FromBody] MaterialStockAdjustDto dto)
        {
            var material = await _db.BuildingMaterials.FirstOrDefaultAsync(m => m.Id == id);
            if (material == null) return NotFound(new { message = "Material item not found." });

            var op = (dto.Operation ?? "add").Trim().ToLowerInvariant();
            var amount = Math.Abs(dto.Amount);

            material.QuantityInStock = op switch
            {
                "consume" or "out" or "subtract" => Math.Max(0, material.QuantityInStock - amount),
                "set" => Math.Max(0, amount),
                _ => material.QuantityInStock + amount
            };

            if (!string.IsNullOrWhiteSpace(dto.Notes))
                material.Notes = dto.Notes.Trim();

            material.LastUpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                id = material.Id,
                quantityInStock = material.QuantityInStock,
                isLowStock = material.QuantityInStock <= material.ReorderLevel
            });
        }

        [HttpDelete("materials/{id:int}")]
        public async Task<IActionResult> DeleteMaterial(int id)
        {
            var material = await _db.BuildingMaterials.FirstOrDefaultAsync(m => m.Id == id);
            if (material == null) return NotFound();

            _db.BuildingMaterials.Remove(material);
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        [HttpGet("report/pdf")]
        public async Task<IActionResult> DownloadPdfReport(
            [FromQuery] string period = "all",
            [FromQuery] int? year = null,
            [FromQuery] int? month = null,
            [FromQuery] int? buildingId = null)
        {
            var normalizedPeriod = (period ?? "all").Trim().ToLowerInvariant();
            var targetYear = year ?? DateTime.UtcNow.Year;
            var targetMonth = Math.Clamp(month ?? DateTime.UtcNow.Month, 1, 12);

            DateTime? rangeStart = null;
            DateTime? rangeEnd = null;
            string periodLabel = "All Time (Complete Inventory Snapshot)";

            if (normalizedPeriod == "monthly")
            {
                rangeStart = new DateTime(targetYear, targetMonth, 1, 0, 0, 0, DateTimeKind.Utc);
                rangeEnd = rangeStart.Value.AddMonths(1);
                periodLabel = $"Monthly Inventory Report — {rangeStart.Value:MMMM yyyy}";
            }
            else if (normalizedPeriod == "yearly")
            {
                rangeStart = new DateTime(targetYear, 1, 1, 0, 0, 0, DateTimeKind.Utc);
                rangeEnd = rangeStart.Value.AddYears(1);
                periodLabel = $"Annual Inventory Report — Year {targetYear}";
            }

            var buildingsQuery = _db.Buildings.AsNoTracking().AsQueryable();
            if (buildingId.HasValue)
            {
                buildingsQuery = buildingsQuery.Where(b => b.Id == buildingId.Value);
            }

            var buildings = await buildingsQuery
                .OrderByDescending(b => b.CreatedAt)
                .Select(b => new InventoryReportBuildingRow(
                    b.Name,
                    b.SisterConcern ?? "Recent Living Ltd",
                    b.PropertyType ?? "Residential",
                    b.Status.ToString(),
                    b.Flats.Count,
                    b.Flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Available),
                    b.Flats.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Sold),
                    b.Materials.Count,
                    b.Materials.Count(m => m.QuantityInStock <= m.ReorderLevel)))
                .ToListAsync();

            var flatsQuery = _db.FlatUnits.AsNoTracking().Include(f => f.Building).AsQueryable();
            var matsQuery = _db.BuildingMaterials.AsNoTracking().Include(m => m.Building).AsQueryable();

            if (buildingId.HasValue)
            {
                flatsQuery = flatsQuery.Where(f => f.BuildingId == buildingId.Value);
                matsQuery = matsQuery.Where(m => m.BuildingId == buildingId.Value);
            }

            if (rangeStart.HasValue && rangeEnd.HasValue)
            {
                flatsQuery = flatsQuery.Where(f => f.UpdatedAt >= rangeStart.Value && f.UpdatedAt < rangeEnd.Value);
                matsQuery = matsQuery.Where(m => m.LastUpdatedAt >= rangeStart.Value && m.LastUpdatedAt < rangeEnd.Value);
            }

            var flatRows = await flatsQuery
                .OrderBy(f => f.Building != null ? f.Building.Name : "")
                .ThenBy(f => f.UnitNumber)
                .Select(f => new InventoryReportFlatRow(
                    f.Building != null ? f.Building.Name : "-",
                    f.UnitNumber,
                    f.FloorLabel,
                    f.UnitType,
                    f.AreaSqFt,
                    f.AvailabilityStatus,
                    string.IsNullOrWhiteSpace(f.AllotteeName)
                        ? "-"
                        : string.IsNullOrWhiteSpace(f.AllotteePhone) ? f.AllotteeName : $"{f.AllotteeName} ({f.AllotteePhone})",
                    f.UpdatedAt))
                .ToListAsync();

            var matRows = await matsQuery
                .OrderBy(m => m.QuantityInStock <= m.ReorderLevel ? 0 : 1)
                .ThenBy(m => m.MaterialName)
                .Select(m => new InventoryReportMaterialRow(
                    m.MaterialName,
                    m.Category,
                    m.Building != null ? m.Building.Name : "Central Warehouse",
                    m.QuantityInStock,
                    m.ReorderLevel,
                    m.Unit,
                    m.QuantityInStock <= m.ReorderLevel,
                    m.LastUpdatedAt))
                .ToListAsync();

            var filterLabel = buildingId.HasValue
                ? (buildings.FirstOrDefault()?.Name ?? $"Site #{buildingId}")
                : "All Buildings & Central Warehouse";

            var pdfBytes = _pdfReportService.BuildInventoryReport(new InventoryReportPdfModel
            {
                PeriodLabel = periodLabel,
                FilterSummary = filterLabel,
                TotalBuildings = buildings.Count,
                AvailableFlats = flatRows.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Available),
                SoldFlats = flatRows.Count(f => f.AvailabilityStatus == FlatAvailabilityStatuses.Sold),
                TotalFlatSqFt = flatRows.Sum(f => f.AreaSqFt ?? 0),
                LowStockCount = matRows.Count(m => m.IsLowStock),
                Buildings = buildings,
                Flats = flatRows,
                Materials = matRows
            });

            var fileSlug = normalizedPeriod switch
            {
                "monthly" => $"inventory-monthly-{targetYear}-{targetMonth:D2}",
                "yearly" => $"inventory-yearly-{targetYear}",
                _ => "inventory-complete-report"
            };
            return File(pdfBytes, "application/pdf", $"{fileSlug}.pdf");
        }

        [HttpGet("report/csv")]
        public async Task<IActionResult> DownloadCsvReport([FromQuery] int? buildingId = null)
        {
            var flatsQuery = _db.FlatUnits.AsNoTracking().Include(f => f.Building).AsQueryable();
            var matsQuery = _db.BuildingMaterials.AsNoTracking().Include(m => m.Building).AsQueryable();

            if (buildingId.HasValue && buildingId.Value > 0)
            {
                flatsQuery = flatsQuery.Where(f => f.BuildingId == buildingId.Value);
                matsQuery = matsQuery.Where(m => m.BuildingId == buildingId.Value);
            }

            var flats = await flatsQuery
                .OrderBy(f => f.Building != null ? f.Building.Name : "")
                .ThenBy(f => f.FloorLabel)
                .ThenBy(f => f.UnitNumber)
                .ToListAsync();

            var mats = await matsQuery
                .OrderBy(m => m.Building != null ? m.Building.Name : "")
                .ThenBy(m => m.MaterialName)
                .ToListAsync();

            static string CsvEscape(string? val)
            {
                var s = val ?? "";
                if (s.Contains('"') || s.Contains(',') || s.Contains('\n') || s.Contains('\r'))
                    return $"\"{s.Replace("\"", "\"\"")}\"";
                return s;
            }

            var sb = new System.Text.StringBuilder();
            sb.AppendLine("FLAT UNITS INVENTORY");
            sb.AppendLine("Building,Unit No,Floor,Type,Area (Sq Ft),Beds,Baths,Facing,Status,Allottee / Buyer,Phone,Notes");
            foreach (var f in flats)
            {
                sb.AppendLine(string.Join(",",
                    CsvEscape(f.Building?.Name),
                    CsvEscape(f.UnitNumber),
                    CsvEscape(f.FloorLabel),
                    CsvEscape(f.UnitType),
                    f.AreaSqFt?.ToString() ?? "",
                    f.Bedrooms?.ToString() ?? "",
                    f.Bathrooms?.ToString() ?? "",
                    CsvEscape(f.Facing),
                    CsvEscape(f.AvailabilityStatus),
                    CsvEscape(f.AllotteeName),
                    CsvEscape(f.AllotteePhone),
                    CsvEscape(f.Notes)));
            }

            sb.AppendLine();
            sb.AppendLine("BUILDING MATERIALS INVENTORY");
            sb.AppendLine("Site / Warehouse,Material,Category,Current Stock,Unit,Reorder Level,Low Stock Alert,Supplier,Storage Location,Notes");
            foreach (var m in mats)
            {
                sb.AppendLine(string.Join(",",
                    CsvEscape(m.Building?.Name ?? "Central Warehouse"),
                    CsvEscape(m.MaterialName),
                    CsvEscape(m.Category),
                    m.QuantityInStock.ToString("0.##"),
                    CsvEscape(m.Unit),
                    m.ReorderLevel.ToString("0.##"),
                    m.QuantityInStock <= m.ReorderLevel ? "LOW STOCK" : "OK",
                    CsvEscape(m.SupplierName),
                    CsvEscape(m.StorageLocation),
                    CsvEscape(m.Notes)));
            }

            var bytes = new System.Text.UTF8Encoding(encoderShouldEmitUTF8Identifier: true).GetBytes(sb.ToString());
            return File(bytes, "text/csv; charset=utf-8", "inventory-report.csv");
        }

        private static string NormalizeFlatStatus(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return FlatAvailabilityStatuses.Available;
            var match = FlatAvailabilityStatuses.All.FirstOrDefault(s =>
                s.Equals(raw.Trim(), StringComparison.OrdinalIgnoreCase));
            return match ?? FlatAvailabilityStatuses.Available;
        }
    }

    public class FlatUnitDto
    {
        [Required]
        public int BuildingId { get; set; }

        [Required, StringLength(40)]
        public string UnitNumber { get; set; } = string.Empty;

        [Required, StringLength(40)]
        public string FloorLabel { get; set; } = string.Empty;

        [StringLength(40)]
        public string? UnitType { get; set; } = "Residential";

        public int? AreaSqFt { get; set; }
        public int? Bedrooms { get; set; }
        public int? Bathrooms { get; set; }
        public int? Balconies { get; set; }

        [StringLength(50)]
        public string? Facing { get; set; }

        [StringLength(30)]
        public string? AvailabilityStatus { get; set; } = FlatAvailabilityStatuses.Available;

        [StringLength(120)]
        public string? AllotteeName { get; set; }

        [StringLength(40)]
        public string? AllotteePhone { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }
    }

    public class FlatStatusPatchDto
    {
        public string? AvailabilityStatus { get; set; }
        public string? AllotteeName { get; set; }
    }

    public class FlatBulkCreateDto
    {
        [Required]
        public int BuildingId { get; set; }

        public int FloorStart { get; set; } = 1;
        public int FloorEnd { get; set; } = 8;

        public List<string> UnitPrefixes { get; set; } = new() { "A", "B" };
        public List<string>? LandownerPrefixes { get; set; }

        [StringLength(40)]
        public string? UnitType { get; set; } = "Residential";

        public int? AreaSqFt { get; set; }
        public int? Bedrooms { get; set; } = 3;
        public int? Bathrooms { get; set; } = 3;
        public int? Balconies { get; set; } = 2;

        [StringLength(50)]
        public string? Facing { get; set; }

        [StringLength(30)]
        public string? DefaultStatus { get; set; } = FlatAvailabilityStatuses.Available;
    }

    public class BuildingMaterialDto
    {
        public int? BuildingId { get; set; }

        [Required, StringLength(120)]
        public string MaterialName { get; set; } = string.Empty;

        [StringLength(60)]
        public string? Category { get; set; }

        [StringLength(30)]
        public string? Unit { get; set; }

        public decimal QuantityInStock { get; set; }
        public decimal ReorderLevel { get; set; }

        [StringLength(120)]
        public string? SupplierName { get; set; }

        [StringLength(120)]
        public string? StorageLocation { get; set; }

        [StringLength(500)]
        public string? Notes { get; set; }
    }

    public class MaterialStockAdjustDto
    {
        public string? Operation { get; set; } = "add"; // add | consume | set
        public decimal Amount { get; set; }
        public string? Notes { get; set; }
    }
}
