using Microsoft.EntityFrameworkCore;
using RealEstatePortfolio.Models.Entities;

namespace RealEstatePortfolio.Data
{
    public static partial class DbInitializer
    {
        private static async Task RemovePlaceholderBuildingsAsync(ApplicationDbContext context)
        {
            var placeholderSlugs = new[]
            {
                "recent-living-crown-heights",
                "recent-properties-waterfront-marina",
                "recent-living-solaris-eco-sanctuary",
                "recent-properties-apex-pinnacle-tower",
                "recent-living-aurora-glasshouse",
                "recent-living-vanguard-horizon"
            };

            var placeholders = await context.Buildings
                .Include(b => b.Images)
                .Include(b => b.Reviews)
                .Where(b => placeholderSlugs.Contains(b.Slug))
                .ToListAsync();

            if (placeholders.Any())
            {
                foreach (var b in placeholders)
                {
                    if (b.Images.Any()) context.BuildingImages.RemoveRange(b.Images);
                    if (b.Reviews.Any()) context.Reviews.RemoveRange(b.Reviews);
                }
                context.Buildings.RemoveRange(placeholders);
                await context.SaveChangesAsync();
            }
        }

        private static async Task EnsureRecentKhanMansionAsync(ApplicationDbContext context)
        {
            if (await context.Buildings.AnyAsync(b => b.Slug == "recent-khan-mansion"))
                return;

            var khan = new Building
            {
                Name = "Recent Khan Mansion",
                Slug = "recent-khan-mansion",
                Address = "Rosulbagh, Askona, Uttara, Dhaka-1230 (VC39+429)",
                Latitude = 23.8528,
                Longitude = 90.4176,
                Status = ProjectStatus.Ongoing,
                CompletionYear = 2026,
                SisterConcern = "Recent Properties Ltd",
                PropertyType = "Residential",
                HandoverDate = "Handover December 2026",
                Facing = "North & South Facing",
                Storied = "G+ 07 Floors",
                ApartmentSize = "1100 Sq. Ft.",
                LandSize = "4 Katha",
                ApartmentContains = "03 Beds, 02 Bath (Attached) & 1 Common, 03 Balconies, Living, Dining, Kitchen",
                StructuralFeatures = "Guard post, Generator Room, Community Space, G+ 07 Floors, Plantation, Residential Property, Machine Room at Roof-Top",
                LongDescription = "<p><strong>Recent Properties Ltd</strong> offers <strong>Recent Khan Mansion</strong>, an attractive residential property for sale in the Hazi Camp, Airport Area (Rosulbagh, Askona, Uttara, Dhaka-1230). Built on 4 Katha with North &amp; South Facing G+07 Floors, it offers spacious 1100 Sq. Ft. 3-bedroom residences with 3 baths, 3 balconies, living, dining, and kitchen—a very suitable dream home for you.</p>",
                NeighborhoodSchools = string.Join("\n", new[]
                {
                    "K C Model School and College, (275, Prembagan, Dakshinkhan, Uttara, Dhaka-1230) ~0.8KM",
                    "Mascot Innovative School And College (141, Ashkona, East Side of Ashkona Community Center, 1 Ashkona College Rd, Dhaka 1230) ~0.3KM",
                    "Northern University Bangladesh, (Ashiyan City Rd, Dhaka 1230) ~1.0KM"
                }),
                NeighborhoodHospitals = string.Join("\n", new[]
                {
                    "Ar-Raha Hospital & Diagnostics Ltd. (Hajicamp, Ashiyan City Rd, Dhaka 1230) ~0.8 km",
                    "KC Hospital & Diagnostic Center, (KC Plaza, 2620 Shahid Latif Rd, Dhaka 1230) ~1.2 km",
                    "Popular Diagnostic Centre Ltd., (Jashimuddin, Road-07, Sector-04, Dhaka 1230) ~2.0KM",
                    "Holy Lab Diagnostic Complex, (House-03 Shayesta Khan Ave, Dhaka 1230) ~2.0KM"
                }),
                NeighborhoodTransit = string.Join("\n", new[]
                {
                    "Haji Camp ~0.5 km",
                    "Airport Main Road Bus Stop ~0.6 km",
                    "Kawla Bus Stop ~1.5 km",
                    "BimanBandar Railway Station ~0.6 km",
                    "Hazarat Sahajalal International Airport ~1.0 km"
                }),
                SeoTitle = "Recent Khan Mansion | Residential Apartments Askona Uttara Dhaka",
                SeoDescription = "Recent Properties Ltd presents Recent Khan Mansion in Rosulbagh, Askona, Uttara, Dhaka-1230. Handover December 2026.",
                CreatedAt = DateTime.UtcNow,
                Images = new List<BuildingImage>
                {
                    new BuildingImage
                    {
                        ImagePath = "/images/properties/recent-khan-mansion.jpg",
                        IsPrimary = true,
                        DisplayOrder = 1,
                        Caption = "Recent Khan Mansion - Exterior Architectural Elevation"
                    }
                }
            };

            context.Buildings.Add(khan);
            await context.SaveChangesAsync();
        }

        private static async Task EnsureTakowaRecentParkAsync(ApplicationDbContext context)
        {
            var park = await context.Buildings
                .Include(b => b.Images)
                .FirstOrDefaultAsync(b => b.Slug == "takowa-recent-park");

            if (park == null)
            {
                park = new Building
                {
                    Slug = "takowa-recent-park",
                    CreatedAt = DateTime.UtcNow
                };
                context.Buildings.Add(park);
            }

            park.Name = "Takowa Recent Park";
            park.Address = "Prembagan Road, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230";
            park.Latitude = 23.8545;
            park.Longitude = 90.4150;
            park.Status = ProjectStatus.Completed;
            park.CompletionYear = 2019;
            park.SisterConcern = "Recent Properties Ltd";
            park.PropertyType = "Residential";
            park.TotalUnits = 45;
            park.HandoverDate = "Handover January 2019";
            park.Facing = "East Facing";
            park.Storied = "G+ 09 Floors";
            park.ApartmentSize = "1075 Sq. Ft.";
            park.LandSize = "10 Katha";
            park.ApartmentContains = "03 Beds, 01 Bath (Attached) & 1 Common, 02 Balconies, Living, Dining, Kitchen";
            park.StructuralFeatures = "Guard post, Generator Room, Community Space, Mosque, G+ 09 Floors, Plantation, Residential Property, Machine Room at Roof-Top, Generator, Substation";
            park.LongDescription = "<p><strong>Recent Properties Ltd</strong> offers <strong>Takowa Recent Park</strong>, an attractive residential property for sale in the Hazi Camp Area (Prembagan Road, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230). Built on 10 Katha with East Facing G+09 Floors (5 units per floor), this development offers comfortable 1075 Sq. Ft. 3-bedroom residences with 2 baths (1 attached &amp; 1 common), 2 balconies, living, dining, and kitchen—plus a dedicated Mosque and community amenities.</p>";
            park.NeighborhoodSchools = string.Join("\n", new[]
            {
                "K C Model School and College, (275, Prembagan, Dakshinkhan, Uttara, Dhaka-1230) ~0.5KM",
                "Armed Police Battalion School & College, (Shayesta Khan Ave, Sector -02, Dhaka 1230) ~1.0KM",
                "Northern University Bangladesh, (Ashiyan City Rd, Dhaka 1230) ~1.0KM"
            });
            park.NeighborhoodHospitals = string.Join("\n", new[]
            {
                "Ar-Raha Hospital & Diagnostics Ltd. (Hajicamp, Ashiyan City Rd, Dhaka 1230) ~0.5 km",
                "KC Hospital & Diagnostic Center, (KC Plaza, 2620 Shahid Latif Rd, Dhaka 1230) ~1.0 km",
                "Popular Diagnostic Centre Ltd., (Jashimuddin, Road-07, Sector-04, Dhaka 1230) ~1.2KM",
                "Holy Lab Diagnostic Complex, (House-03 Shayesta Khan Ave, Dhaka 1230) ~1.1KM"
            });
            park.NeighborhoodTransit = string.Join("\n", new[]
            {
                "Haji Camp ~0.2 km",
                "Airport Main Road Bus Stop ~0.5 km",
                "Jashimuddin Bus Stop ~1.1 km",
                "BimanBandar Railway Station ~0.5 km",
                "Hazarat Sahajalal International Airport ~0.8 km"
            });
            park.SeoTitle = "Takowa Recent Park | Residential Apartments Dakshinkhan Dhaka";
            park.SeoDescription = "Recent Properties Ltd presents Takowa Recent Park on Prembagan Road, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230. Handover January 2019.";

            const string targetImagePath = "/images/properties/takowa-recent-park.jpg";
            foreach (var img in park.Images.Where(i => i.ImagePath != targetImagePath))
            {
                img.IsPrimary = false;
                if (img.DisplayOrder <= 1)
                    img.DisplayOrder = 2;
            }

            var primaryImg = park.Images.FirstOrDefault(i => i.ImagePath == targetImagePath);
            if (primaryImg == null)
            {
                park.Images.Add(new BuildingImage
                {
                    ImagePath = targetImagePath,
                    IsPrimary = true,
                    DisplayOrder = 1,
                    Caption = "Takowa Recent Park - Exterior Architectural Elevation"
                });
            }
            else
            {
                primaryImg.IsPrimary = true;
                primaryImg.DisplayOrder = 1;
                primaryImg.Caption = "Takowa Recent Park - Exterior Architectural Elevation";
            }

            await context.SaveChangesAsync();
        }

        private static async Task EnsureRecentBurichongParkAsync(ApplicationDbContext context)
        {
            var burichong = await context.Buildings
                .Include(b => b.Images)
                .FirstOrDefaultAsync(b => b.Slug == "recent-burichong-park");

            if (burichong == null)
            {
                burichong = new Building
                {
                    Slug = "recent-burichong-park",
                    CreatedAt = DateTime.UtcNow
                };
                context.Buildings.Add(burichong);
            }

            burichong.Name = "Recent Burichong Park";
            burichong.Address = "House-69, Road-02, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230";
            burichong.Latitude = 23.8548;
            burichong.Longitude = 90.4148;
            burichong.Status = ProjectStatus.Completed;
            burichong.CompletionYear = 2023;
            burichong.SisterConcern = "Recent Living Ltd";
            burichong.PropertyType = "Residential";
            burichong.TotalUnits = 16;
            burichong.HandoverDate = "Handover December 2023";
            burichong.Facing = "East Facing";
            burichong.Storied = "G+ 08 Floors";
            burichong.ApartmentSize = "1470 Sq. Ft. | 1425 Sq. Ft.";
            burichong.LandSize = "10 Katha";
            burichong.ApartmentContains = "03 Beds, 02 Bath (Attached) & 1 Common, 03 Balconies, Living, Dining, Kitchen";
            burichong.StructuralFeatures = "Guard post, Generator Room, Community Space, G+ 08 Floors, Plantation, Residential Property, Machine Room at Roof-Top, Generator, Substation";
            burichong.LongDescription = "<p><strong>Recent Living Ltd</strong> offers <strong>Recent Burichong Park</strong>, an attractive residential property for sale in the Hazi Camp Area (House-69, Road-02, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230). Built on 10 Katha with East Facing G+08 Floors (2 exclusive units per floor), this completed development offers spacious 1470 Sq. Ft. and 1425 Sq. Ft. 3-bedroom residences with 3 baths (2 attached &amp; 1 common), 3 balconies, living, dining, and kitchen—a very suitable dream home for you.</p>";
            burichong.NeighborhoodSchools = string.Join("\n", new[]
            {
                "K C Model School and College, (275, Prembagan, Dakshinkhan, Uttara, Dhaka-1230) ~0.5KM",
                "Armed Police Battalion School & College, (Shayesta Khan Ave, Sector -02, Dhaka 1230) ~1.0KM",
                "Northern University Bangladesh, (Ashiyan City Rd, Dhaka 1230) ~1.0KM"
            });
            burichong.NeighborhoodHospitals = string.Join("\n", new[]
            {
                "Ar-Raha Hospital & Diagnostics Ltd. (Hajicamp, Ashiyan City Rd, Dhaka 1230) ~0.5 km",
                "KC Hospital & Diagnostic Center, (KC Plaza, 2620 Shahid Latif Rd, Dhaka 1230) ~1.0 km",
                "Popular Diagnostic Centre Ltd., (Jashimuddin, Road-07, Sector-04, Dhaka 1230) ~1.2KM",
                "Holy Lab Diagnostic Complex, (House-03 Shayesta Khan Ave, Dhaka 1230) ~1.1KM"
            });
            burichong.NeighborhoodTransit = string.Join("\n", new[]
            {
                "Haji Camp ~0.2 km",
                "Airport Main Road Bus Stop ~0.5 km",
                "Jashimuddin Bus Stop ~1.1 km",
                "BimanBandar Railway Station ~0.5 km",
                "Hazarat Sahajalal International Airport ~0.8 km"
            });
            burichong.SeoTitle = "Recent Burichong Park | Residential Apartments Dakshinkhan";
            burichong.SeoDescription = "Recent Living Ltd presents Recent Burichong Park at House-69, Road-02, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230. Handover December 2023.";

            const string targetImagePath = "/images/properties/recent-burichong-park.jpg";
            foreach (var img in burichong.Images.Where(i => i.ImagePath != targetImagePath))
            {
                img.IsPrimary = false;
                if (img.DisplayOrder <= 1)
                    img.DisplayOrder = 2;
            }

            var primaryImg = burichong.Images.FirstOrDefault(i => i.ImagePath == targetImagePath);
            if (primaryImg == null)
            {
                burichong.Images.Add(new BuildingImage
                {
                    ImagePath = targetImagePath,
                    IsPrimary = true,
                    DisplayOrder = 1,
                    Caption = "Recent Burichong Park - Exterior Architectural Elevation"
                });
            }
            else
            {
                primaryImg.IsPrimary = true;
                primaryImg.DisplayOrder = 1;
                primaryImg.Caption = "Recent Burichong Park - Exterior Architectural Elevation";
            }

            await context.SaveChangesAsync();
        }

        private static async Task EnsureRecentJahanaraGardenAsync(ApplicationDbContext context)
        {
            var jahanara = await context.Buildings
                .Include(b => b.Images)
                .FirstOrDefaultAsync(b => b.Slug == "recent-jahanara-garden");

            if (jahanara == null)
            {
                jahanara = new Building
                {
                    Slug = "recent-jahanara-garden",
                    CreatedAt = DateTime.UtcNow
                };
                context.Buildings.Add(jahanara);
            }

            jahanara.Name = "Recent Jahanara Garden";
            jahanara.Address = "KC School Road, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230 (VC47+HGW, Israfil mosjid road, Dhaka 1230)";
            jahanara.Latitude = 23.8564;
            jahanara.Longitude = 90.4138;
            jahanara.Status = ProjectStatus.Ongoing;
            jahanara.CompletionYear = null;
            jahanara.SisterConcern = "Recent Living Ltd";
            jahanara.PropertyType = "Residential";
            jahanara.TotalUnits = 27;
            jahanara.HandoverDate = "On Going";
            jahanara.Facing = "South Facing";
            jahanara.Storied = "G+ 09 Floors";
            jahanara.ApartmentSize = "1444 Sq. Ft. | 1438 Sq. Ft. | 1407 Sq. Ft.";
            jahanara.LandSize = "6.5 Katha";
            jahanara.ApartmentContains = "03 Beds, 02 Bath (Attached) & 1 Common, 03 Balconies, Living, Dining, Kitchen";
            jahanara.StructuralFeatures = "Guard post, Generator Room, Community Space, G+ 09 Floors, Plantation, Residential Property, Machine Room at Roof-Top, Generator, Substation";
            jahanara.LongDescription = "<p><strong>Recent Living Ltd</strong> offers <strong>Recent Jahanara Garden</strong>, an attractive residential property for sale in the Hazi Camp Area (KC School Road, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230; VC47+HGW, Israfil Mosjid Road). Built on 6.5 Katha with South Facing G+09 Floors, this ongoing development offers spacious 1444 Sq. Ft., 1438 Sq. Ft., and 1407 Sq. Ft. 3-bedroom residences with 3 baths (2 attached &amp; 1 common), 3 balconies, living, dining, and kitchen—a very suitable dream home for you.</p>";
            jahanara.NeighborhoodSchools = string.Join("\n", new[]
            {
                "K C Model School and College, (275, Prembagan, Dakshinkhan, Uttara, Dhaka-1230) ~0.1KM",
                "Armed Police Battalion School & College, (Shayesta Khan Ave, Sector -02, Dhaka 1230) ~1.5KM",
                "Northern University Bangladesh, (Ashiyan City Rd, Dhaka 1230) ~1.0KM"
            });
            jahanara.NeighborhoodHospitals = string.Join("\n", new[]
            {
                "Ar-Raha Hospital & Diagnostics Ltd. (Hajicamp, Ashiyan City Rd, Dhaka 1230) ~0.5 km",
                "KC Hospital & Diagnostic Center, (KC Plaza, 2620 Shahid Latif Rd, Dhaka 1230) ~1.0 km",
                "Popular Diagnostic Centre Ltd., (Jashimuddin, Road-07, Sector-04, Dhaka 1230) ~1.2KM",
                "Holy Lab Diagnostic Complex, (House-03 Shayesta Khan Ave, Dhaka 1230) ~1.1KM"
            });
            jahanara.NeighborhoodTransit = string.Join("\n", new[]
            {
                "Haji Camp ~0.2 km",
                "Airport Main Road Bus Stop ~0.5 km",
                "Jashimuddin Bus Stop ~1.1 km",
                "BimanBandar Railway Station ~0.5 km",
                "Hazarat Sahajalal International Airport ~0.8 km"
            });
            jahanara.SeoTitle = "Recent Jahanara Garden | Residential Apartments Dakshinkhan";
            jahanara.SeoDescription = "Recent Living Ltd presents Recent Jahanara Garden on KC School Road, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230 (On Going).";

            const string targetImagePath = "/images/properties/recent-jahanara-garden.jpg";
            foreach (var img in jahanara.Images.Where(i => i.ImagePath != targetImagePath))
            {
                img.IsPrimary = false;
                if (img.DisplayOrder <= 1)
                    img.DisplayOrder = 2;
            }

            var primaryImg = jahanara.Images.FirstOrDefault(i => i.ImagePath == targetImagePath);
            if (primaryImg == null)
            {
                jahanara.Images.Add(new BuildingImage
                {
                    ImagePath = targetImagePath,
                    IsPrimary = true,
                    DisplayOrder = 1,
                    Caption = "Recent Jahanara Garden - Exterior Architectural Elevation"
                });
            }
            else
            {
                primaryImg.IsPrimary = true;
                primaryImg.DisplayOrder = 1;
                primaryImg.Caption = "Recent Jahanara Garden - Exterior Architectural Elevation";
            }

            await context.SaveChangesAsync();
        }

        private static async Task EnsureRecentSorkarTowerAsync(ApplicationDbContext context)
        {
            var sorkar = await context.Buildings
                .Include(b => b.Images)
                .FirstOrDefaultAsync(b => b.Slug == "recent-sorkar-tower");

            if (sorkar == null)
            {
                sorkar = new Building
                {
                    Slug = "recent-sorkar-tower",
                    CreatedAt = DateTime.UtcNow
                };
                context.Buildings.Add(sorkar);
            }

            sorkar.Name = "Recent Sorkar Tower";
            sorkar.Address = "Citycomplex Road, Amtola, Askona, Uttara, Dhaka-1230 (Behind SHOPNO, BANK)";
            sorkar.Latitude = 23.85387;
            sorkar.Longitude = 90.42015;
            sorkar.Status = ProjectStatus.Upcoming;
            sorkar.CompletionYear = null;
            sorkar.SisterConcern = "Recent Living Ltd";
            sorkar.PropertyType = "Mix";
            sorkar.TotalUnits = 18;
            sorkar.HandoverDate = "Upcoming";
            sorkar.Facing = "East & South Facing";
            sorkar.Storied = "B+G+ 08 Floors";
            sorkar.ApartmentSize = "1400 Sq. Ft. | 1300 Sq. Ft.";
            sorkar.LandSize = "8 Katha";
            sorkar.ApartmentContains = "03 Beds, 02 Bath (Attached) & 1 Common, 03 Balconies, Living, Dining, Kitchen";
            sorkar.StructuralFeatures = "Guard post, Generator Room, Community Space, B+G+ 08 Floors, Plantation, Residential Property, Machine Room at Roof-Top, Generator, Substation";
            sorkar.LongDescription = "<p><strong>Recent Living Ltd</strong> offers <strong>Recent Sorkar Tower</strong>, an attractive commercial and residential development in Askona (Citycomplex Road, Amtola, Askona, Uttara, Dhaka-1230, Behind SHOPNO, BANK). Built on 8 Katha with East &amp; South Facing B+G+08 Floors, this upcoming development features 1400 Sq. Ft. and 1300 Sq. Ft. 3-bedroom residences with 3 baths (2 attached &amp; 1 common), 3 balconies, living, dining, and kitchen—plus dedicated commercial spaces and complete modern amenities.</p>";
            sorkar.NeighborhoodSchools = string.Join("\n", new[]
            {
                "K C Model School and College, (275, Prembagan, Dakshinkhan, Uttara, Dhaka-1230) ~1.0KM",
                "Mascot Innovative School And College (141, Ashkona, East Side of Ashkona Community Center, 1 Ashkona College Rd, Dhaka 1230) ~0.5KM",
                "Northern University Bangladesh, (Ashiyan City Rd, Dhaka 1230) ~1.0KM"
            });
            sorkar.NeighborhoodHospitals = string.Join("\n", new[]
            {
                "Ar-Raha Hospital & Diagnostics Ltd. (Hajicamp, Ashiyan City Rd, Dhaka 1230) ~1.0 km",
                "KC Hospital & Diagnostic Center, (KC Plaza, 2620 Shahid Latif Rd, Dhaka 1230) ~1.0 km",
                "Popular Diagnostic Centre Ltd., (Jashimuddin, Road-07, Sector-04, Dhaka 1230) ~2.0KM",
                "Holy Lab Diagnostic Complex, (House-03 Shayesta Khan Ave, Dhaka 1230) ~2.0KM"
            });
            sorkar.NeighborhoodTransit = string.Join("\n", new[]
            {
                "Haji Camp ~0.8 km",
                "Airport Main Road Bus Stop ~0.8 km",
                "Kawla Bus Stop ~1.0 km",
                "BimanBandar Railway Station ~1.0 km",
                "Hazarat Sahajalal International Airport ~1.0 km"
            });
            sorkar.SeoTitle = "Recent Sorkar Tower | Commercial & Residential Askona Dhaka";
            sorkar.SeoDescription = "Recent Living Ltd presents Recent Sorkar Tower on Citycomplex Road, Amtola, Askona, Uttara, Dhaka-1230 (Up Coming Commercial + Residential).";

            var targetPhotos = new[]
            {
                new { Path = "/images/properties/recent-sorkar-tower-1.jpg", IsPrimary = true, Order = 1, Caption = "Recent Sorkar Tower - Corner Architectural Perspective" },
                new { Path = "/images/properties/recent-sorkar-tower-2.jpg", IsPrimary = false, Order = 2, Caption = "Recent Sorkar Tower - Front Elevation & Commercial Podium" }
            };

            foreach (var img in sorkar.Images.Where(i => targetPhotos.All(t => t.Path != i.ImagePath)))
            {
                img.IsPrimary = false;
                if (img.DisplayOrder <= 2)
                    img.DisplayOrder = 3;
            }

            foreach (var t in targetPhotos)
            {
                var existing = sorkar.Images.FirstOrDefault(i => i.ImagePath == t.Path);
                if (existing == null)
                {
                    sorkar.Images.Add(new BuildingImage
                    {
                        ImagePath = t.Path,
                        IsPrimary = t.IsPrimary,
                        DisplayOrder = t.Order,
                        Caption = t.Caption
                    });
                }
                else
                {
                    existing.IsPrimary = t.IsPrimary;
                    existing.DisplayOrder = t.Order;
                    existing.Caption = t.Caption;
                }
            }

            await context.SaveChangesAsync();
        }

        private static async Task EnsureRecentNoorMansionAsync(ApplicationDbContext context)
        {
            var noor = await context.Buildings
                .Include(b => b.Images)
                .FirstOrDefaultAsync(b => b.Slug == "recent-noor-mansion");

            if (noor == null)
            {
                noor = new Building
                {
                    Slug = "recent-noor-mansion",
                    CreatedAt = DateTime.UtcNow
                };
                context.Buildings.Add(noor);
            }

            noor.Name = "Recent Noor Mansion";
            noor.Address = "House-254, Road-01, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230 (VC47+64J, Dhaka 1230)";
            noor.Latitude = 23.8555;
            noor.Longitude = 90.4130;
            noor.Status = ProjectStatus.Ongoing;
            noor.CompletionYear = null;
            noor.SisterConcern = "Recent Living Ltd";
            noor.PropertyType = "Residential";
            noor.TotalUnits = 18;
            noor.HandoverDate = "On Going";
            noor.Facing = "West Facing";
            noor.Storied = "G+ 09 Floors";
            noor.ApartmentSize = "1438 Sq. Ft. | 1372 Sq. Ft. | 1348 Sq. Ft. | 1265 Sq. Ft. | 1235 Sq. Ft.";
            noor.LandSize = "11 Katha";
            noor.ApartmentContains = "03 Beds, 02 Bath (Attached) & 1 Common, 03 Balconies, Living, Dining, Kitchen";
            noor.StructuralFeatures = "Guard post, Generator Room, Community Space, G+ 09 Floors, Plantation, Residential Property, Machine Room at Roof-Top, Substation";
            noor.LongDescription = "<p><strong>Recent Living Ltd</strong> offers <strong>Recent Noor Mansion</strong>, an attractive residential property for sale in the Hazi Camp Area (House-254, Road-01, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230; VC47+64J, Dhaka 1230). Built on 11 Katha with West Facing G+09 Floors, this ongoing development offers spacious 1438 Sq. Ft., 1372 Sq. Ft., 1348 Sq. Ft., 1265 Sq. Ft., and 1235 Sq. Ft. 3-bedroom residences with 3 baths (2 attached &amp; 1 common), 3 balconies, living, dining, and kitchen—a very suitable dream home for you.</p>";
            noor.NeighborhoodSchools = string.Join("\n", new[]
            {
                "K C Model School and College, (275, Prembagan, Dakshinkhan, Uttara, Dhaka-1230) ~0.5KM",
                "Armed Police Battalion School & College, (Shayesta Khan Ave, Sector -02, Dhaka 1230) ~1.0KM",
                "Northern University Bangladesh, (Ashiyan City Rd, Dhaka 1230) ~1.0KM"
            });
            noor.NeighborhoodHospitals = string.Join("\n", new[]
            {
                "Ar-Raha Hospital & Diagnostics Ltd. (Hajicamp, Ashiyan City Rd, Dhaka 1230) ~0.5 km",
                "KC Hospital & Diagnostic Center, (KC Plaza, 2620 Shahid Latif Rd, Dhaka 1230) ~1.0 km",
                "Popular Diagnostic Centre Ltd., (Jashimuddin, Road-07, Sector-04, Dhaka 1230) ~1.2KM",
                "Holy Lab Diagnostic Complex, (House-03 Shayesta Khan Ave, Dhaka 1230) ~1.1KM"
            });
            noor.NeighborhoodTransit = string.Join("\n", new[]
            {
                "Haji Camp ~0.2 km",
                "Airport Main Road Bus Stop ~0.5 km",
                "Jashimuddin Bus Stop ~1.1 km",
                "BimanBandar Railway Station ~0.5 km",
                "Hazarat Sahajalal International Airport ~0.8 km"
            });
            noor.SeoTitle = "Recent Noor Mansion | Residential Apartments Dakshinkhan";
            noor.SeoDescription = "Recent Living Ltd presents Recent Noor Mansion at House-254, Road-01, Dakshingawair, Dakshinkhan, Uttara, Dhaka-1230 (On Going).";

            const string targetImagePath = "/images/properties/recent-noor-mansion.jpg";
            foreach (var img in noor.Images.Where(i => i.ImagePath != targetImagePath))
            {
                img.IsPrimary = false;
                if (img.DisplayOrder <= 1)
                    img.DisplayOrder = 2;
            }

            var primaryImg = noor.Images.FirstOrDefault(i => i.ImagePath == targetImagePath);
            if (primaryImg == null)
            {
                noor.Images.Add(new BuildingImage
                {
                    ImagePath = targetImagePath,
                    IsPrimary = true,
                    DisplayOrder = 1,
                    Caption = "Recent Noor Mansion - Exterior Architectural Elevation"
                });
            }
            else
            {
                primaryImg.IsPrimary = true;
                primaryImg.DisplayOrder = 1;
                primaryImg.Caption = "Recent Noor Mansion - Exterior Architectural Elevation";
            }

            await context.SaveChangesAsync();
        }
    }
}
