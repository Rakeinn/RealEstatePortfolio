using Microsoft.EntityFrameworkCore;
using RealEstatePortfolio.Models.Entities;

namespace RealEstatePortfolio.Data
{
    public static partial class DbInitializer
    {
        private static async Task EnsureRecentRenuGardenAsync(ApplicationDbContext context)
        {
            if (await context.Buildings.AnyAsync(b => b.Slug == "recent-renu-garden"))
            {
                return;
            }

            var renu = new Building
            {
                Name = "Recent Renu Garden",
                Slug = "recent-renu-garden",
                Address = "House 44, Road 02, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230 (VC47+69 Dhaka)",
                Latitude = 23.855562,
                Longitude = 90.413438,
                Status = ProjectStatus.Completed,
                CompletionYear = 2025,
                SisterConcern = "Recent Living Ltd",
                PropertyType = "Mix",
                TotalUnits = 24,
                HandoverDate = "Handover December 2025",
                Facing = "East Facing",
                Storied = "B+G+08 Floors",
                ApartmentSize = "1466 Sq. Ft. | 1133 Sq. Ft.",
                LandSize = "8 Katha",
                ApartmentContains = "03 Beds, 02 Bath (Attached) & 1 Common, 03 Balconies, Living, Dining, Kitchen",
                StructuralFeatures = "Guard post, Generator Room, Community Space, Plantation, Machine Room at Roof-Top, Generator, Substation",
                LongDescription = "<p>Recent Living Ltd offers Recent Renu Garden, an attractive residential and commercial property in the Hazi Camp area of Dakshinkhan, Uttara, designed for comfortable family living and lasting value.</p>",
                NeighborhoodSchools = "K C Model School and College (275, Prembagan, Dakshinkhan, Uttara, Dhaka-1230) ~0.2KM\nArmed Police Battalion School & College (Shayesta Khan Ave, Sector-02, Dhaka 1230) ~1.5KM\nNorthern University Bangladesh (Ashiyan City Rd, Dhaka 1230) ~1.0KM",
                NeighborhoodHospitals = "Ar-Raha Hospital & Diagnostics Ltd. (Hajicamp, Ashiyan City Rd, Dhaka 1230) ~0.5 km\nKC Hospital & Diagnostic Center (KC Plaza, 2620 Shahid Latif Rd, Dhaka 1230) ~1.0 km\nPopular Diagnostic Centre Ltd. (Jashimuddin, Road-07, Sector-04, Dhaka 1230) ~1.2KM\nHoly Lab Diagnostic Complex (House-03 Shayesta Khan Ave, Dhaka 1230) ~1.1KM",
                NeighborhoodTransit = "Haji Camp ~0.2 km\nAirport Main Road Bus Stop ~0.5 km\nJashimuddin Bus Stop ~1.1 km\nBimanBandar Railway Station ~0.5 km\nHazrat Shahjalal International Airport ~0.8 km",
                CreatedAt = DateTime.UtcNow.AddDays(-60),
                Images = new List<BuildingImage>
                {
                    new BuildingImage
                    {
                        ImagePath = "/images/properties/recent-renu-garden.jpg",
                        Caption = "Recent Renu Garden — Exterior",
                        IsPrimary = true,
                        DisplayOrder = 1
                    }
                }
            };

            context.Buildings.Add(renu);
            await context.SaveChangesAsync();
        }
    }
}
