using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;
using RealEstatePortfolio.Models.ViewModels;
using RealEstatePortfolio.Services;

namespace RealEstatePortfolio.Controllers.Api
{
    [ApiController]
    [Route("api")]
    public class HomeApiController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IContentService _contentService;
        private readonly IEmailNotificationService _emailService;
        private readonly IMemoryCache _cache;

        public HomeApiController(
            ApplicationDbContext db,
            IContentService contentService,
            IEmailNotificationService emailService,
            IMemoryCache cache)
        {
            _db = db;
            _contentService = contentService;
            _emailService = emailService;
            _cache = cache;
        }

        [HttpGet("home")]
        public async Task<IActionResult> GetHome()
        {
            if (_cache.TryGetValue(PublicCacheKeys.HomeSummary, out object? cachedPayload) && cachedPayload != null)
            {
                return Ok(cachedPayload);
            }
            var recentProjects = await _db.Buildings
                .AsNoTracking()
                .OrderByDescending(b => b.CreatedAt)
                .Take(6)
                .Select(b => new
                {
                    id = b.Id,
                    name = b.Name,
                    slug = b.Slug,
                    address = b.Address,
                    latitude = b.Latitude,
                    longitude = b.Longitude,
                    handoverDate = b.HandoverDate,
                    status = (int)b.Status,
                    statusText = b.Status.ToString(),
                    completionYear = b.CompletionYear,
                    propertyType = b.PropertyType ?? "Residential",
                    sisterConcern = b.SisterConcern ?? "Recent Properties Ltd",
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

            var counts = await _db.Buildings
                .AsNoTracking()
                .GroupBy(b => b.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync();

            int completedCount = counts.FirstOrDefault(c => c.Status == ProjectStatus.Completed)?.Count ?? 0;
            int ongoingCount = counts.FirstOrDefault(c => c.Status == ProjectStatus.Ongoing)?.Count ?? 0;
            int upcomingCount = counts.FirstOrDefault(c => c.Status == ProjectStatus.Upcoming)?.Count ?? 0;
            int totalCount = completedCount + ongoingCount + upcomingCount;

            var homeContent = await _contentService.GetPageContentsAsync("Home");
            var aboutContent = await _contentService.GetPageContentsAsync("About");
            var contactContent = await _contentService.GetPageContentsAsync("Contact");
            var livingContent = await _contentService.GetPageContentsAsync("Living");
            var footerContent = await _contentService.GetPageContentsAsync("Footer");

            var payload = new
            {
                recentProjects,
                totalProjectsCount = totalCount,
                completedProjectsCount = completedCount,
                ongoingProjectsCount = ongoingCount,
                upcomingProjectsCount = upcomingCount,
                content = homeContent,
                aboutContent,
                contactContent,
                livingContent,
                footerContent
            };

            _cache.Set(PublicCacheKeys.HomeSummary, payload, TimeSpan.FromMinutes(2));
            return Ok(payload);
        }

        [HttpGet("living")]
        public async Task<IActionResult> GetLivingProjects()
        {
            var projects = await _db.Buildings
                .AsNoTracking()
                .Where(b => b.SisterConcern == "Recent Living Ltd")
                .OrderByDescending(b => b.CreatedAt)
                .Select(b => new
                {
                    id = b.Id,
                    name = b.Name,
                    slug = b.Slug,
                    address = b.Address,
                    latitude = b.Latitude,
                    longitude = b.Longitude,
                    handoverDate = b.HandoverDate,
                    status = (int)b.Status,
                    statusText = b.Status.ToString(),
                    completionYear = b.CompletionYear,
                    propertyType = b.PropertyType ?? "Residential",
                    sisterConcern = b.SisterConcern ?? "Recent Living Ltd",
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

            return Ok(new { projects });
        }

        [HttpPost("contact")]
        public async Task<IActionResult> SubmitContact([FromBody] ContactFormViewModel model)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { success = false, message = "Please fill in all required fields accurately." });
            }

            var lead = new ContactLead
            {
                ClientName = model.ClientName.Trim(),
                EmailAddress = model.EmailAddress.Trim(),
                PhoneNumber = model.PhoneNumber?.Trim(),
                Subject = model.Subject.Trim(),
                Message = model.Message.Trim(),
                PreferredProjectSlug = model.PreferredProjectSlug,
                TargetedConcern = string.IsNullOrWhiteSpace(model.TargetedConcern) ? "Recent Group Corporate" : model.TargetedConcern.Trim(),
                SubmittedAt = DateTime.UtcNow,
                IsRead = false
            };

            _db.ContactLeads.Add(lead);
            await _db.SaveChangesAsync();
            await _emailService.SendLeadNotificationAsync(lead);

            return Ok(new
            {
                success = true,
                message = "Thank you! Your inquiry has been received. Our team will contact you within 24 hours."
            });
        }
    }
}
