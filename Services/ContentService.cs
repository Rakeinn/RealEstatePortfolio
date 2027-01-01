using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using RealEstatePortfolio.Data;
using RealEstatePortfolio.Models.Entities;

namespace RealEstatePortfolio.Services
{
    public static class PublicCacheKeys
    {
        public const string HomeSummary = "Public_HomeSummary_v1";
        public const string ProjectsDefault = "Public_ProjectsDefault_v1";
        public const string PageContentAll = "PageContent_ALL_GROUPED_v1";
    }

    public class ContentService : IContentService
    {
        private readonly ApplicationDbContext _db;
        private readonly IMemoryCache _cache;

        public ContentService(ApplicationDbContext db, IMemoryCache cache)
        {
            _db = db;
            _cache = cache;
        }

        private async Task<Dictionary<string, Dictionary<string, string>>> GetGroupedContentsAsync()
        {
            if (_cache.TryGetValue(PublicCacheKeys.PageContentAll, out Dictionary<string, Dictionary<string, string>>? grouped) && grouped != null)
            {
                return grouped;
            }

            var items = await _db.PageContents
                .AsNoTracking()
                .ToListAsync();

            var map = new Dictionary<string, Dictionary<string, string>>(StringComparer.OrdinalIgnoreCase);
            foreach (var item in items)
            {
                if (!map.TryGetValue(item.PageName, out var pageDict))
                {
                    pageDict = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                    map[item.PageName] = pageDict;
                }
                pageDict[item.SectionKey] = item.ContentValue ?? string.Empty;
            }

            _cache.Set(PublicCacheKeys.PageContentAll, map, TimeSpan.FromMinutes(10));
            return map;
        }

        public async Task<string> GetContentAsync(string pageName, string sectionKey, string defaultValue = "")
        {
            var dict = await GetPageContentsAsync(pageName);
            return dict.TryGetValue(sectionKey, out var value) ? value : defaultValue;
        }

        public async Task<Dictionary<string, string>> GetPageContentsAsync(string pageName)
        {
            var grouped = await GetGroupedContentsAsync();
            return grouped.TryGetValue(pageName, out var pageDict)
                ? new Dictionary<string, string>(pageDict, StringComparer.OrdinalIgnoreCase)
                : new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        }

        public async Task UpdateContentAsync(string pageName, string sectionKey, string contentValue)
        {
            var item = await _db.PageContents
                .FirstOrDefaultAsync(c => c.PageName.ToLower() == pageName.ToLower() && c.SectionKey.ToLower() == sectionKey.ToLower());

            if (item == null)
            {
                _db.PageContents.Add(new PageContent
                {
                    PageName = pageName,
                    SectionKey = sectionKey,
                    ContentValue = contentValue
                });
            }
            else
            {
                item.ContentValue = contentValue;
            }

            await _db.SaveChangesAsync();

            _cache.Remove(PublicCacheKeys.PageContentAll);
            _cache.Remove(PublicCacheKeys.HomeSummary);
        }
    }
}
