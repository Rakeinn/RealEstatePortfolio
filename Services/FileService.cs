using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace RealEstatePortfolio.Services
{
    public class FileService : IFileService
    {
        private readonly IWebHostEnvironment _env;

        public FileService(IWebHostEnvironment env)
        {
            _env = env;
        }

        private const long MaxImageBytes = 10 * 1024 * 1024;
        private const long MaxPdfBytes = 25 * 1024 * 1024;

        public async Task<string> SaveImageAsync(IFormFile file, string subFolder = "properties")
        {
            if (file == null || file.Length == 0) return string.Empty;
            if (file.Length > MaxImageBytes)
            {
                throw new InvalidOperationException("Image file size cannot exceed 10 MB.");
            }

            var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".webp", ".avif" };
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!allowedExtensions.Contains(extension))
            {
                throw new InvalidOperationException("Invalid image file format. Allowed: JPG, PNG, WEBP, AVIF.");
            }

            var safeFolder = Path.GetFileName(subFolder.Trim());
            if (string.IsNullOrEmpty(safeFolder)) safeFolder = "properties";

            var uploadsFolder = Path.Combine(_env.WebRootPath, "images", safeFolder);
            Directory.CreateDirectory(uploadsFolder);

            var uniqueFileName = $"{Guid.NewGuid():N}{extension}";
            var filePath = Path.Combine(uploadsFolder, uniqueFileName);

            using (var fileStream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(fileStream);
            }

            return $"/images/{safeFolder}/{uniqueFileName}";
        }

        public async Task<string> SavePdfBrochureAsync(IFormFile file)
        {
            if (file == null || file.Length == 0) return string.Empty;
            if (file.Length > MaxPdfBytes)
            {
                throw new InvalidOperationException("PDF brochure cannot exceed 25 MB.");
            }

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (extension != ".pdf")
            {
                throw new InvalidOperationException("Only PDF brochures are allowed.");
            }

            var uploadsFolder = Path.Combine(_env.WebRootPath, "brochures");
            Directory.CreateDirectory(uploadsFolder);

            var uniqueFileName = $"{Guid.NewGuid():N}.pdf";
            var filePath = Path.Combine(uploadsFolder, uniqueFileName);

            using (var fileStream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(fileStream);
            }

            return $"/brochures/{uniqueFileName}";
        }

        public bool DeleteFile(string relativePath)
        {
            if (string.IsNullOrWhiteSpace(relativePath)) return false;

            try
            {
                var webRootFull = Path.GetFullPath(_env.WebRootPath);
                var cleanPath = relativePath.TrimStart('/', '\\').Replace('/', Path.DirectorySeparatorChar);
                var fullPath = Path.GetFullPath(Path.Combine(webRootFull, cleanPath));
                if (!fullPath.StartsWith(webRootFull + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                {
                    return false;
                }
                if (File.Exists(fullPath))
                {
                    File.Delete(fullPath);
                    return true;
                }
            }
            catch
            {
                // Log and swallow file deletion errors
            }
            return false;
        }
    }
}
