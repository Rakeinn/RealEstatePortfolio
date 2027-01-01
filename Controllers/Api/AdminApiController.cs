using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Models.ViewModels;
using RealEstatePortfolio.Services;
using System.Text.RegularExpressions;

namespace RealEstatePortfolio.Controllers.Api
{
    [ApiController]
    [Route("api/admin")]
    [Authorize(Roles = "Admin,Editor")]
    public class AdminApiController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IFileService _fileService;
        private readonly IContentService _contentService;
        private readonly IMemoryCache _cache;

        public AdminApiController(
            ApplicationDbContext db,
            IFileService fileService,
            IContentService contentService,
            IMemoryCache cache)
        {
            _db = db;
            _fileService = fileService;
            _contentService = contentService;
            _cache = cache;
        }

        private void InvalidatePublicCaches()
        {
            _cache.Remove(PublicCacheKeys.HomeSummary);
            _cache.Remove(PublicCacheKeys.ProjectsDefault);
            _cache.Remove(PublicCacheKeys.PageContentAll);
        }

        [HttpGet("dashboard")]
        public async Task<IActionResult> Dashboard()
        {
            var statusCounts = await _db.Buildings.AsNoTracking()
                .GroupBy(b => b.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync();

            int completed = statusCounts.FirstOrDefault(x => x.Status == ProjectStatus.Completed)?.Count ?? 0;
            int ongoing = statusCounts.FirstOrDefault(x => x.Status == ProjectStatus.Ongoing)?.Count ?? 0;
            int upcoming = statusCounts.FirstOrDefault(x => x.Status == ProjectStatus.Upcoming)?.Count ?? 0;

            int totalLeads = await _db.ContactLeads.AsNoTracking().CountAsync();
            int unreadLeads = await _db.ContactLeads.AsNoTracking().CountAsync(l => !l.IsRead);

            var recentLeads = await _db.ContactLeads.AsNoTracking()
                .OrderByDescending(l => l.SubmittedAt)
                .Take(5)
                .ToListAsync();

            return Ok(new
            {
                totalProjects = completed + ongoing + upcoming,
                completedProjects = completed,
                ongoingProjects = ongoing,
                upcomingProjects = upcoming,
                totalLeads,
                unreadLeads,
                recentLeads
            });
        }

        [HttpGet("projects")]
        public async Task<IActionResult> GetProjects()
        {
            var list = await _db.Buildings
                .AsNoTracking()
                .OrderByDescending(b => b.CreatedAt)
                .Select(b => new
                {
                    id = b.Id,
                    name = b.Name,
                    slug = b.Slug,
                    address = b.Address,
                    status = (int)b.Status,
                    statusText = b.Status.ToString(),
                    completionYear = b.CompletionYear,
                    propertyType = b.PropertyType ?? "Residential",
                    sisterConcern = b.SisterConcern ?? "Recent Living Ltd",
                    handoverDate = b.HandoverDate,
                    facing = b.Facing,
                    storied = b.Storied,
                    apartmentSize = b.ApartmentSize,
                    landSize = b.LandSize,
                    primaryImage = b.Images.OrderBy(i => i.DisplayOrder).Where(i => i.IsPrimary).Select(i => i.ImagePath).FirstOrDefault()
                                   ?? b.Images.OrderBy(i => i.DisplayOrder).Select(i => i.ImagePath).FirstOrDefault()
                                   ?? "/images/properties/lumina-1.svg",
                    imageCount = b.Images.Count
                })
                .ToListAsync();

            return Ok(new { projects = list });
        }

        [HttpGet("projects/{id:int}")]
        public async Task<IActionResult> GetProject(int id)
        {
            var b = await _db.Buildings
                .AsNoTracking()
                .Include(x => x.Images.OrderBy(i => i.DisplayOrder))
                .FirstOrDefaultAsync(x => x.Id == id);

            if (b == null) return NotFound();

            return Ok(new
            {
                id = b.Id,
                name = b.Name,
                slug = b.Slug,
                address = b.Address,
                latitude = b.Latitude,
                longitude = b.Longitude,
                status = (int)b.Status,
                completionYear = b.CompletionYear,
                sisterConcern = b.SisterConcern ?? "Recent Living Ltd",
                propertyType = b.PropertyType ?? "Residential",
                totalUnits = b.TotalUnits,
                handoverDate = b.HandoverDate,
                facing = b.Facing,
                storied = b.Storied,
                apartmentSize = b.ApartmentSize,
                landSize = b.LandSize,
                apartmentContains = b.ApartmentContains,
                structuralFeatures = b.StructuralFeatures,
                longDescription = b.LongDescription,
                neighborhoodSchools = b.NeighborhoodSchools,
                neighborhoodHospitals = b.NeighborhoodHospitals,
                neighborhoodTransit = b.NeighborhoodTransit,
                seoTitle = b.SeoTitle,
                seoDescription = b.SeoDescription,
                images = b.Images.OrderBy(i => i.DisplayOrder).Select(i => new
                {
                    id = i.Id,
                    imagePath = i.ImagePath,
                    caption = i.Caption,
                    isPrimary = i.IsPrimary,
                    displayOrder = i.DisplayOrder
                })
            });
        }

        [HttpPost("projects")]
        public async Task<IActionResult> CreateProject([FromForm] AdminProjectEditViewModel model)
        {
            var slug = GenerateSlug(string.IsNullOrWhiteSpace(model.Slug) ? model.Name : model.Slug);
            if (await _db.Buildings.AnyAsync(b => b.Slug.ToLower() == slug.ToLower()))
            {
                return BadRequest(new { message = "A project with this URL slug already exists." });
            }

            var building = new Building
            {
                Name = model.Name.Trim(),
                Slug = slug,
                Address = model.Address?.Trim(),
                Latitude = model.Latitude,
                Longitude = model.Longitude,
                Status = model.Status,
                CompletionYear = model.CompletionYear,
                SisterConcern = model.SisterConcern?.Trim() ?? "Recent Living Ltd",
                PropertyType = model.PropertyType?.Trim() ?? "Residential",
                TotalUnits = model.TotalUnits,
                HandoverDate = model.HandoverDate?.Trim(),
                Facing = model.Facing?.Trim(),
                Storied = model.Storied?.Trim(),
                ApartmentSize = model.ApartmentSize?.Trim(),
                LandSize = model.LandSize?.Trim(),
                ApartmentContains = model.ApartmentContains?.Trim(),
                NeighborhoodSchools = model.NeighborhoodSchools?.Trim(),
                NeighborhoodHospitals = model.NeighborhoodHospitals?.Trim(),
                NeighborhoodTransit = model.NeighborhoodTransit?.Trim(),
                StructuralFeatures = model.StructuralFeatures?.Trim(),
                LongDescription = model.LongDescription,
                SeoTitle = model.SeoTitle?.Trim(),
                SeoDescription = model.SeoDescription?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            _db.Buildings.Add(building);
            await _db.SaveChangesAsync();

            if (model.NewImages != null && model.NewImages.Any())
            {
                int order = 1;
                foreach (var imgFile in model.NewImages)
                {
                    try
                    {
                        var imgPath = await _fileService.SaveImageAsync(imgFile);
                        if (!string.IsNullOrEmpty(imgPath))
                        {
                            _db.BuildingImages.Add(new BuildingImage
                            {
                                BuildingId = building.Id,
                                ImagePath = imgPath,
                                IsPrimary = (order == 1),
                                DisplayOrder = order,
                                Caption = $"{building.Name} View {order}"
                            });
                            order++;
                        }
                    }
                    catch (InvalidOperationException ex)
                    {
                        return BadRequest(new { error = ex.Message });
                    }
                }
            }
            else
            {
                _db.BuildingImages.Add(new BuildingImage
                {
                    BuildingId = building.Id,
                    ImagePath = "/images/properties/lumina-1.svg",
                    IsPrimary = true,
                    DisplayOrder = 1,
                    Caption = $"{building.Name} Exterior"
                });
            }

            await _db.SaveChangesAsync();
            InvalidatePublicCaches();
            return Ok(new { success = true, id = building.Id, slug = building.Slug });
        }

        [HttpPut("projects/{id:int}")]
        public async Task<IActionResult> UpdateProject(int id, [FromForm] AdminProjectEditViewModel model)
        {
            var building = await _db.Buildings.Include(b => b.Images).FirstOrDefaultAsync(b => b.Id == id);
            if (building == null) return NotFound();

            var slug = GenerateSlug(string.IsNullOrWhiteSpace(model.Slug) ? model.Name : model.Slug);
            if (await _db.Buildings.AnyAsync(b => b.Slug.ToLower() == slug.ToLower() && b.Id != id))
            {
                return BadRequest(new { message = "Another project is already using this URL slug." });
            }

            building.Name = model.Name.Trim();
            building.Slug = slug;
            building.Address = model.Address?.Trim();
            building.Latitude = model.Latitude;
            building.Longitude = model.Longitude;
            building.Status = model.Status;
            building.CompletionYear = model.CompletionYear;
            building.SisterConcern = model.SisterConcern?.Trim() ?? "Recent Living Ltd";
            building.PropertyType = model.PropertyType?.Trim() ?? "Residential";
            building.TotalUnits = model.TotalUnits;
            building.HandoverDate = model.HandoverDate?.Trim();
            building.Facing = model.Facing?.Trim();
            building.Storied = model.Storied?.Trim();
            building.ApartmentSize = model.ApartmentSize?.Trim();
            building.LandSize = model.LandSize?.Trim();
            building.ApartmentContains = model.ApartmentContains?.Trim();
            building.NeighborhoodSchools = model.NeighborhoodSchools?.Trim();
            building.NeighborhoodHospitals = model.NeighborhoodHospitals?.Trim();
            building.NeighborhoodTransit = model.NeighborhoodTransit?.Trim();
            building.StructuralFeatures = model.StructuralFeatures?.Trim();
            building.LongDescription = model.LongDescription;
            building.SeoTitle = model.SeoTitle?.Trim();
            building.SeoDescription = model.SeoDescription?.Trim();

            if (model.NewImages != null && model.NewImages.Any())
            {
                int maxOrder = building.Images.Any() ? building.Images.Max(i => i.DisplayOrder) : 0;
                foreach (var imgFile in model.NewImages)
                {
                    try
                    {
                        var imgPath = await _fileService.SaveImageAsync(imgFile);
                        if (!string.IsNullOrEmpty(imgPath))
                        {
                            maxOrder++;
                            _db.BuildingImages.Add(new BuildingImage
                            {
                                BuildingId = building.Id,
                                ImagePath = imgPath,
                                IsPrimary = !building.Images.Any(),
                                DisplayOrder = maxOrder,
                                Caption = $"{building.Name} Gallery {maxOrder}"
                            });
                        }
                    }
                    catch (InvalidOperationException ex)
                    {
                        return BadRequest(new { error = ex.Message });
                    }
                }
            }

            await _db.SaveChangesAsync();
            InvalidatePublicCaches();
            return Ok(new { success = true, id = building.Id, slug = building.Slug });
        }

        [HttpDelete("projects/{id:int}")]
        public async Task<IActionResult> DeleteProject(int id)
        {
            var building = await _db.Buildings.Include(b => b.Images).FirstOrDefaultAsync(b => b.Id == id);
            if (building == null) return NotFound();

            foreach (var img in building.Images)
            {
                _fileService.DeleteFile(img.ImagePath);
            }

            // Null optional references explicitly so SQL Server NO ACTION FKs never block delete
            await _db.FinanceTransactions.Where(t => t.BuildingId == id)
                .ExecuteUpdateAsync(s => s.SetProperty(t => t.BuildingId, (int?)null));
            await _db.FinanceAccounts.Where(a => a.BuildingId == id)
                .ExecuteUpdateAsync(s => s.SetProperty(a => a.BuildingId, (int?)null));
            await _db.BuildingMaterials.Where(m => m.BuildingId == id)
                .ExecuteUpdateAsync(s => s.SetProperty(m => m.BuildingId, (int?)null));

            _db.Buildings.Remove(building);
            await _db.SaveChangesAsync();
            InvalidatePublicCaches();
            return Ok(new { success = true });
        }

        [HttpPost("projects/{buildingId:int}/images/{imageId:int}/primary")]
        public async Task<IActionResult> SetPrimaryImage(int buildingId, int imageId)
        {
            var images = await _db.BuildingImages.Where(i => i.BuildingId == buildingId).ToListAsync();
            foreach (var img in images)
            {
                img.IsPrimary = (img.Id == imageId);
            }
            await _db.SaveChangesAsync();
            InvalidatePublicCaches();
            return Ok(new { success = true });
        }

        [HttpDelete("images/{imageId:int}")]
        public async Task<IActionResult> DeleteImage(int imageId)
        {
            var img = await _db.BuildingImages.FindAsync(imageId);
            if (img == null) return NotFound();
            _fileService.DeleteFile(img.ImagePath);
            _db.BuildingImages.Remove(img);
            await _db.SaveChangesAsync();
            InvalidatePublicCaches();
            return Ok(new { success = true });
        }

        [HttpGet("leads")]
        public async Task<IActionResult> GetLeads()
        {
            var leads = await _db.ContactLeads.AsNoTracking()
                .OrderByDescending(l => l.SubmittedAt)
                .ToListAsync();
            return Ok(new { leads });
        }

        [HttpPost("leads/{id:int}/read")]
        public async Task<IActionResult> MarkLeadRead(int id)
        {
            var lead = await _db.ContactLeads.FindAsync(id);
            if (lead == null) return NotFound();
            lead.IsRead = true;
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        [HttpDelete("leads/{id:int}")]
        public async Task<IActionResult> DeleteLead(int id)
        {
            var lead = await _db.ContactLeads.FindAsync(id);
            if (lead == null) return NotFound();
            _db.ContactLeads.Remove(lead);
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        [HttpGet("content")]
        public async Task<IActionResult> GetContent()
        {
            var contents = await _db.PageContents.AsNoTracking()
                .OrderBy(c => c.PageName)
                .ThenBy(c => c.SectionKey)
                .ToListAsync();
            return Ok(new { contents });
        }

        [HttpPut("content/{id:int}")]
        public async Task<IActionResult> UpdateContent(int id, [FromBody] ContentUpdateDto dto)
        {
            var item = await _db.PageContents.FindAsync(id);
            if (item == null) return NotFound();
            await _contentService.UpdateContentAsync(item.PageName, item.SectionKey, dto.ContentValue);
            return Ok(new { success = true });
        }

        [HttpPost("content")]
        public async Task<IActionResult> UpsertContent([FromBody] ContentUpsertDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.PageName) || string.IsNullOrWhiteSpace(dto.SectionKey))
            {
                return BadRequest(new { error = "PageName and SectionKey are required." });
            }
            await _contentService.UpdateContentAsync(dto.PageName.Trim(), dto.SectionKey.Trim(), dto.ContentValue ?? string.Empty);
            var saved = await _db.PageContents.AsNoTracking()
                .FirstOrDefaultAsync(c => c.PageName.ToLower() == dto.PageName.Trim().ToLower() &&
                                          c.SectionKey.ToLower() == dto.SectionKey.Trim().ToLower());
            return Ok(new { success = true, item = saved });
        }

        [HttpDelete("content/{id:int}")]
        public async Task<IActionResult> DeleteContent(int id)
        {
            var item = await _db.PageContents.FindAsync(id);
            if (item == null) return NotFound();
            _db.PageContents.Remove(item);
            await _db.SaveChangesAsync();
            InvalidatePublicCaches();
            return Ok(new { success = true });
        }

        private static string GenerateSlug(string phrase)
        {
            if (string.IsNullOrWhiteSpace(phrase)) return Guid.NewGuid().ToString("n")[..8];
            string str = phrase.ToLowerInvariant().Trim();
            str = Regex.Replace(str, @"[^a-z0-9\s-]", "");
            str = Regex.Replace(str, @"\s+", "-").Trim('-');
            str = Regex.Replace(str, @"-+", "-");
            return str;
        }
    }

    public class ContentUpdateDto
    {
        public string ContentValue { get; set; } = string.Empty;
    }

    public class ContentUpsertDto
    {
        public string PageName { get; set; } = string.Empty;
        public string SectionKey { get; set; } = string.Empty;
        public string ContentValue { get; set; } = string.Empty;
    }
}
