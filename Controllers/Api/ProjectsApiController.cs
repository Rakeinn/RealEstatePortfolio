using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Services;

namespace RealEstatePortfolio.Controllers.Api
{
    [ApiController]
    [Route("api/projects")]
    public class ProjectsApiController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IMemoryCache _cache;

        public ProjectsApiController(ApplicationDbContext db, IMemoryCache cache)
        {
            _db = db;
            _cache = cache;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? searchTerm,
            [FromQuery] ProjectStatus? status,
            [FromQuery] string? propertyType,
            [FromQuery] string? sisterConcern,
            [FromQuery] string? sortBy)
        {
            bool isDefaultQuery = !status.HasValue &&
                string.IsNullOrWhiteSpace(propertyType) &&
                string.IsNullOrWhiteSpace(sisterConcern) &&
                string.IsNullOrWhiteSpace(searchTerm) &&
                (string.IsNullOrWhiteSpace(sortBy) || sortBy == "newest");

            if (isDefaultQuery && _cache.TryGetValue(PublicCacheKeys.ProjectsDefault, out object? cachedProjects) && cachedProjects != null)
            {
                return Ok(cachedProjects);
            }
            var query = _db.Buildings.AsNoTracking().AsQueryable();

            if (status.HasValue)
                query = query.Where(b => b.Status == status.Value);

            if (!string.IsNullOrWhiteSpace(propertyType))
            {
                var pt = propertyType.Trim().ToLower();
                query = query.Where(b => b.PropertyType != null && b.PropertyType.ToLower() == pt);
            }

            if (!string.IsNullOrWhiteSpace(sisterConcern))
            {
                var sc = sisterConcern.Trim();
                query = query.Where(b => b.SisterConcern == sc);
            }

            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                var term = searchTerm.Trim().ToLower();
                query = query.Where(b =>
                    b.Name.ToLower().Contains(term) ||
                    (b.Address != null && b.Address.ToLower().Contains(term)) ||
                    (b.StructuralFeatures != null && b.StructuralFeatures.ToLower().Contains(term)));
            }

            query = sortBy switch
            {
                "name_asc" => query.OrderBy(b => b.Name),
                "year_desc" => query.OrderByDescending(b => b.CompletionYear ?? 0),
                _ => query.OrderByDescending(b => b.CreatedAt)
            };

            var projects = await query
                .Select(b => new
                {
                    id = b.Id,
                    name = b.Name,
                    slug = b.Slug,
                    address = b.Address,
                    latitude = b.Latitude,
                    longitude = b.Longitude,
                    status = (int)b.Status,
                    statusText = b.Status.ToString(),
                    completionYear = b.CompletionYear,
                    propertyType = b.PropertyType ?? "Residential",
                    sisterConcern = b.SisterConcern ?? "Recent Properties Ltd",
                    handoverDate = b.HandoverDate,
                    facing = b.Facing,
                    storied = b.Storied,
                    structuralFeatures = b.StructuralFeatures,
                    primaryImage = b.Images
                        .OrderBy(i => i.DisplayOrder)
                        .Where(i => i.IsPrimary)
                        .Select(i => i.ImagePath)
                        .FirstOrDefault()
                        ?? b.Images
                            .OrderBy(i => i.DisplayOrder)
                            .Select(i => i.ImagePath)
                            .FirstOrDefault()
                        ?? "/images/properties/lumina-1.svg"
                })
                .ToListAsync();

            var concerns = await _db.Buildings
                .AsNoTracking()
                .Where(b => b.SisterConcern != null && b.SisterConcern != "")
                .Select(b => b.SisterConcern!)
                .Distinct()
                .OrderBy(s => s)
                .ToListAsync();

            var totalCount = await _db.Buildings.AsNoTracking().CountAsync();

            var result = new
            {
                count = projects.Count,
                totalCount,
                projects,
                availableSisterConcerns = concerns
            };

            if (isDefaultQuery)
            {
                _cache.Set(PublicCacheKeys.ProjectsDefault, result, TimeSpan.FromMinutes(2));
            }

            return Ok(result);
        }

        [HttpGet("{slug}")]
        public async Task<IActionResult> GetBySlug(string slug)
        {
            if (string.IsNullOrWhiteSpace(slug))
                return BadRequest(new { message = "Slug is required." });

            var building = await _db.Buildings
                .AsNoTracking()
                .Include(b => b.Images.OrderBy(i => i.DisplayOrder))
                .FirstOrDefaultAsync(b => b.Slug.ToLower() == slug.Trim().ToLower());

            if (building == null)
                return NotFound(new { message = "Project not found." });

            var similar = await _db.Buildings
                .AsNoTracking()
                .Where(b => b.Id != building.Id &&
                           (b.SisterConcern == building.SisterConcern || b.PropertyType == building.PropertyType))
                .OrderByDescending(b => b.CreatedAt)
                .Take(3)
                .Select(b => new
                {
                    id = b.Id,
                    name = b.Name,
                    slug = b.Slug,
                    address = b.Address,
                    latitude = b.Latitude,
                    longitude = b.Longitude,
                    status = (int)b.Status,
                    statusText = b.Status.ToString(),
                    propertyType = b.PropertyType ?? "Residential",
                    sisterConcern = b.SisterConcern ?? "Recent Properties Ltd",
                    primaryImage = b.Images
                        .OrderBy(i => i.DisplayOrder)
                        .Where(i => i.IsPrimary)
                        .Select(i => i.ImagePath)
                        .FirstOrDefault()
                        ?? b.Images
                            .OrderBy(i => i.DisplayOrder)
                            .Select(i => i.ImagePath)
                            .FirstOrDefault()
                        ?? "/images/properties/lumina-1.svg"
                })
                .ToListAsync();

            return Ok(new
            {
                building = new
                {
                    id = building.Id,
                    name = building.Name,
                    slug = building.Slug,
                    address = building.Address,
                    latitude = building.Latitude,
                    longitude = building.Longitude,
                    status = (int)building.Status,
                    statusText = building.Status.ToString(),
                    completionYear = building.CompletionYear,
                    sisterConcern = building.SisterConcern ?? "Recent Properties Ltd",
                    propertyType = building.PropertyType ?? "Residential",
                    totalUnits = building.TotalUnits,
                    handoverDate = building.HandoverDate,
                    facing = building.Facing,
                    storied = building.Storied,
                    apartmentSize = building.ApartmentSize,
                    landSize = building.LandSize,
                    apartmentContains = building.ApartmentContains,
                    apartmentContainsList = building.ApartmentContainsList,
                    longDescription = building.LongDescription,
                    structuralFeatures = building.StructuralFeatures,
                    featureList = building.FeatureList,
                    neighborhoodSchoolsList = building.NeighborhoodSchoolsList,
                    neighborhoodHospitalsList = building.NeighborhoodHospitalsList,
                    neighborhoodTransitList = building.NeighborhoodTransitList,
                    images = building.Images.OrderBy(i => i.DisplayOrder).Select(i => new
                    {
                        id = i.Id,
                        imagePath = i.ImagePath,
                        caption = i.Caption,
                        isPrimary = i.IsPrimary,
                        displayOrder = i.DisplayOrder
                    })
                },
                similarProjects = similar
            });
        }
    }
}
