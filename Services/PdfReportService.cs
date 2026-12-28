using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace RealEstatePortfolio.Services
{
    public interface IPdfReportService
    {
        byte[] BuildFinanceReport(FinanceReportPdfModel model);
        byte[] BuildInventoryReport(InventoryReportPdfModel model);
    }

    public class PdfReportService : IPdfReportService
    {
        private static string Money(decimal value)
        {
            var abs = Math.Abs(value);
            var text = abs.ToString("N2");
            return value < 0 ? $"-BDT {text}" : $"BDT {text}";
        }

        private static string ShortDate(DateTime dt) => dt.ToString("dd MMM yyyy");

        public byte[] BuildFinanceReport(FinanceReportPdfModel model)
        {
            var pdf = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4.Landscape());
                    page.Margin(24);
                    page.DefaultTextStyle(x => x.FontSize(8.5f));

                    page.Header().Column(col =>
                    {
                        col.Item().Row(row =>
                        {
                            row.RelativeItem().Column(left =>
                            {
                                left.Item().Text("RECENT LIVING LTD & RECENT PROPERTIES LTD")
                                    .FontSize(14).Bold().FontColor(Colors.Blue.Darken3);
                                left.Item().Text($"Finance & Accounting Statement — {model.PeriodLabel}")
                                    .FontSize(10.5f).SemiBold().FontColor(Colors.Grey.Darken3);
                            });
                            row.ConstantItem(210).AlignRight().Column(right =>
                            {
                                right.Item().Text($"Scope: {model.FilterSummary}").FontSize(8).FontColor(Colors.Grey.Darken2);
                                right.Item().Text($"Generated: {DateTime.UtcNow.AddHours(6):dd MMM yyyy, hh:mm tt} BST")
                                    .FontSize(8).FontColor(Colors.Grey.Darken1);
                            });
                        });
                        col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Colors.Blue.Darken2);
                    });

                    page.Content().PaddingVertical(10).Column(col =>
                    {
                        col.Spacing(12);

                        // 1. Category Summary
                        col.Item().Text("1. Ledger Category Summary").FontSize(10.5f).Bold().FontColor(Colors.Blue.Darken3);
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(2.4f);
                                columns.RelativeColumn(1f);
                                columns.RelativeColumn(1.8f);
                                columns.RelativeColumn(1.8f);
                                columns.RelativeColumn(1.8f);
                            });

                            static IContainer HeaderCell(IContainer c) =>
                                c.Background(Colors.Blue.Darken3).Padding(5);

                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Category").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Accounts").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Total Credit / Billed").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Total Debit / Paid").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Net Balance").FontColor(Colors.White).Bold();
                            });

                            var alt = false;
                            foreach (var row in model.Categories)
                            {
                                var bg = alt ? Colors.Grey.Lighten4 : Colors.White;
                                alt = !alt;
                                table.Cell().Background(bg).Padding(4).Text(row.Label);
                                table.Cell().Background(bg).Padding(4).AlignRight().Text(row.AccountCount.ToString());
                                table.Cell().Background(bg).Padding(4).AlignRight().Text(Money(row.TotalCredit));
                                table.Cell().Background(bg).Padding(4).AlignRight().Text(Money(row.TotalDebit));
                                table.Cell().Background(bg).Padding(4).AlignRight().Text(Money(row.NetBalance)).Bold();
                            }
                        });

                        // 2. Site Costing Breakdown
                        if (model.ProjectBreakdown.Count > 0)
                        {
                            col.Item().Text("2. Project Site Costing").FontSize(10.5f).Bold().FontColor(Colors.Blue.Darken3);
                            col.Item().Table(table =>
                            {
                                table.ColumnsDefinition(columns =>
                                {
                                    columns.RelativeColumn(2.4f);
                                    columns.RelativeColumn(1.6f);
                                    columns.RelativeColumn(1.6f);
                                    columns.RelativeColumn(1.6f);
                                    columns.RelativeColumn(1.5f);
                                    columns.RelativeColumn(0.9f);
                                });

                                static IContainer HeaderCell(IContainer c) =>
                                    c.Background(Colors.Teal.Darken3).Padding(5);

                                table.Header(h =>
                                {
                                    h.Cell().Element(HeaderCell).Text("Project Site").FontColor(Colors.White).Bold();
                                    h.Cell().Element(HeaderCell).AlignRight().Text("Payable Billed (Cr)").FontColor(Colors.White).Bold();
                                    h.Cell().Element(HeaderCell).AlignRight().Text("Payable Paid (Dr)").FontColor(Colors.White).Bold();
                                    h.Cell().Element(HeaderCell).AlignRight().Text("Payable / Adv. Net").FontColor(Colors.White).Bold();
                                    h.Cell().Element(HeaderCell).AlignRight().Text("Site Salary Paid").FontColor(Colors.White).Bold();
                                    h.Cell().Element(HeaderCell).AlignRight().Text("Vouchers").FontColor(Colors.White).Bold();
                                });

                                var alt = false;
                                foreach (var p in model.ProjectBreakdown)
                                {
                                    var bg = alt ? Colors.Grey.Lighten4 : Colors.White;
                                    alt = !alt;
                                    table.Cell().Background(bg).Padding(4).Text(p.BuildingName);
                                    table.Cell().Background(bg).Padding(4).AlignRight().Text(Money(p.PayableBilled));
                                    table.Cell().Background(bg).Padding(4).AlignRight().Text(Money(p.PayablePaid));
                                    table.Cell().Background(bg).Padding(4).AlignRight().Text(Money(p.PayableNet)).Bold();
                                    table.Cell().Background(bg).Padding(4).AlignRight().Text(Money(p.SalaryDisbursed));
                                    table.Cell().Background(bg).Padding(4).AlignRight().Text(p.VoucherCount.ToString());
                                }
                            });
                        }

                        // 3. Account Ledgers
                        col.Item().Text($"3. Account Balances ({model.Accounts.Count})").FontSize(10.5f).Bold().FontColor(Colors.Blue.Darken3);
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(0.8f);
                                columns.RelativeColumn(2.1f);
                                columns.RelativeColumn(1.2f);
                                columns.RelativeColumn(1.5f);
                                columns.RelativeColumn(1.4f);
                                columns.RelativeColumn(1.4f);
                                columns.RelativeColumn(1.4f);
                            });

                            static IContainer HeaderCell(IContainer c) =>
                                c.Background(Colors.BlueGrey.Darken3).Padding(4);

                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Code").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Account / Party").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Category").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Project / Company").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Credit").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Debit").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Balance").FontColor(Colors.White).Bold();
                            });

                            if (model.Accounts.Count == 0)
                            {
                                table.Cell().ColumnSpan(7).Padding(8).AlignCenter().Text("No account activity for the selected period.");
                            }
                            else
                            {
                                var alt = false;
                                foreach (var a in model.Accounts)
                                {
                                    var bg = alt ? Colors.Grey.Lighten4 : Colors.White;
                                    alt = !alt;
                                    table.Cell().Background(bg).Padding(3).Text(a.AccountCode);
                                    table.Cell().Background(bg).Padding(3).Text(a.AccountName);
                                    table.Cell().Background(bg).Padding(3).Text(a.Category);
                                    table.Cell().Background(bg).Padding(3).Text(a.SiteOrCompany);
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text(Money(a.TotalCredit));
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text(Money(a.TotalDebit));
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text(Money(a.Balance)).Bold();
                                }
                            }
                        });

                        // 4. Vouchers Register
                        col.Item().Text($"4. Voucher Transactions ({model.Vouchers.Count})").FontSize(10.5f).Bold().FontColor(Colors.Blue.Darken3);
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(1.1f);
                                columns.RelativeColumn(1f);
                                columns.RelativeColumn(1.8f);
                                columns.RelativeColumn(2.6f);
                                columns.RelativeColumn(1.1f);
                                columns.RelativeColumn(1.3f);
                                columns.RelativeColumn(1.3f);
                            });

                            static IContainer HeaderCell(IContainer c) =>
                                c.Background(Colors.BlueGrey.Darken4).Padding(4);

                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Date").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Voucher").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Party / Account").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Description").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Method").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Credit").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Debit").FontColor(Colors.White).Bold();
                            });

                            if (model.Vouchers.Count == 0)
                            {
                                table.Cell().ColumnSpan(7).Padding(8).AlignCenter().Text("No voucher entries recorded during this period.");
                            }
                            else
                            {
                                var alt = false;
                                foreach (var v in model.Vouchers)
                                {
                                    var bg = alt ? Colors.Grey.Lighten4 : Colors.White;
                                    alt = !alt;
                                    table.Cell().Background(bg).Padding(3).Text(ShortDate(v.EntryDate));
                                    table.Cell().Background(bg).Padding(3).Text(v.VoucherNo);
                                    table.Cell().Background(bg).Padding(3).Text(v.AccountName);
                                    table.Cell().Background(bg).Padding(3).Text(v.Description);
                                    table.Cell().Background(bg).Padding(3).Text(v.PaymentMethod);
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text(v.CreditAmount > 0 ? Money(v.CreditAmount) : "-");
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text(v.DebitAmount > 0 ? Money(v.DebitAmount) : "-");
                                }
                            }
                        });

                        // 5. Workbook Sign-off Blocks
                        col.Item().PaddingTop(18).Row(row =>
                        {
                            row.Spacing(24);
                            foreach (var role in new[] { "Accountant", "Auditor / Inspector", "Managing Director", "Chairman" })
                            {
                                row.RelativeItem().Column(sig =>
                                {
                                    sig.Item().LineHorizontal(0.8f).LineColor(Colors.Grey.Darken1);
                                    sig.Item().PaddingTop(3).AlignCenter().Text(role).FontSize(8).SemiBold().FontColor(Colors.Grey.Darken2);
                                });
                            }
                        });
                    });

                    page.Footer().AlignCenter().Text(x =>
                    {
                        x.Span("Recent Living Ltd & Recent Properties Ltd — Official Accounting Statement | Page ");
                        x.CurrentPageNumber();
                        x.Span(" of ");
                        x.TotalPages();
                    });
                });
            });

            return pdf.GeneratePdf();
        }

        public byte[] BuildInventoryReport(InventoryReportPdfModel model)
        {
            var pdf = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4.Landscape());
                    page.Margin(24);
                    page.DefaultTextStyle(x => x.FontSize(8.5f));

                    page.Header().Column(col =>
                    {
                        col.Item().Row(row =>
                        {
                            row.RelativeItem().Column(left =>
                            {
                                left.Item().Text("RECENT LIVING LTD — INVENTORY MANAGEMENT REPORT")
                                    .FontSize(14).Bold().FontColor(Colors.Green.Darken3);
                                left.Item().Text($"Buildings, Flat Allocations & Material Stock — {model.PeriodLabel}")
                                    .FontSize(10.5f).SemiBold().FontColor(Colors.Grey.Darken3);
                            });
                            row.ConstantItem(220).AlignRight().Column(right =>
                            {
                                right.Item().Text($"Scope: {model.FilterSummary}").FontSize(8).FontColor(Colors.Grey.Darken2);
                                right.Item().Text($"Generated: {DateTime.UtcNow.AddHours(6):dd MMM yyyy, hh:mm tt} BST")
                                    .FontSize(8).FontColor(Colors.Grey.Darken1);
                            });
                        });
                        col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Colors.Green.Darken2);
                    });

                    page.Content().PaddingVertical(10).Column(col =>
                    {
                        col.Spacing(12);

                        // KPI Banner Row
                        col.Item().Row(row =>
                        {
                            row.Spacing(10);
                            void StatBox(string label, string val)
                            {
                                row.RelativeItem().Border(1).BorderColor(Colors.Grey.Lighten1).Padding(6).Column(c =>
                                {
                                    c.Item().Text(label).FontSize(7.5f).FontColor(Colors.Grey.Darken1);
                                    c.Item().Text(val).FontSize(11).Bold().FontColor(Colors.Black);
                                });
                            }

                            StatBox("Buildings", model.TotalBuildings.ToString());
                            StatBox("Flats Matched", model.Flats.Count.ToString());
                            StatBox("Available / Sold", $"{model.AvailableFlats} Avail / {model.SoldFlats} Sold");
                            StatBox("Total Flat Area", $"{model.TotalFlatSqFt:N0} Sq Ft");
                            StatBox("Materials Matched", model.Materials.Count.ToString());
                            StatBox("Low Stock Alerts", model.LowStockCount.ToString());
                        });

                        // 1. Building Summary
                        col.Item().Text("1. Portfolio Buildings Summary").FontSize(10.5f).Bold().FontColor(Colors.Green.Darken3);
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(2.2f);
                                columns.RelativeColumn(1.5f);
                                columns.RelativeColumn(1f);
                                columns.RelativeColumn(1f);
                                columns.RelativeColumn(0.8f);
                                columns.RelativeColumn(0.8f);
                                columns.RelativeColumn(0.8f);
                                columns.RelativeColumn(0.8f);
                                columns.RelativeColumn(0.9f);
                            });

                            static IContainer HeaderCell(IContainer c) =>
                                c.Background(Colors.Green.Darken3).Padding(4);

                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Building").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Concern").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Type").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Status").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Flats").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Avail").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Sold").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Mat.").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Low").FontColor(Colors.White).Bold();
                            });

                            var alt = false;
                            foreach (var b in model.Buildings)
                            {
                                var bg = alt ? Colors.Grey.Lighten4 : Colors.White;
                                alt = !alt;
                                table.Cell().Background(bg).Padding(3).Text(b.Name);
                                table.Cell().Background(bg).Padding(3).Text(b.SisterConcern);
                                table.Cell().Background(bg).Padding(3).Text(b.PropertyType);
                                table.Cell().Background(bg).Padding(3).Text(b.StatusText);
                                table.Cell().Background(bg).Padding(3).AlignRight().Text(b.FlatCount.ToString());
                                table.Cell().Background(bg).Padding(3).AlignRight().Text(b.AvailableFlats.ToString());
                                table.Cell().Background(bg).Padding(3).AlignRight().Text(b.SoldFlats.ToString());
                                table.Cell().Background(bg).Padding(3).AlignRight().Text(b.MaterialCount.ToString());
                                table.Cell().Background(bg).Padding(3).AlignRight().Text(b.LowStockMaterials.ToString());
                            }
                        });

                        // 2. Flats Inventory
                        col.Item().Text($"2. Flat Units Inventory ({model.Flats.Count})").FontSize(10.5f).Bold().FontColor(Colors.Green.Darken3);
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(1.9f);
                                columns.RelativeColumn(0.9f);
                                columns.RelativeColumn(0.9f);
                                columns.RelativeColumn(0.9f);
                                columns.RelativeColumn(0.9f);
                                columns.RelativeColumn(1f);
                                columns.RelativeColumn(1.8f);
                                columns.RelativeColumn(1.1f);
                            });

                            static IContainer HeaderCell(IContainer c) =>
                                c.Background(Colors.BlueGrey.Darken3).Padding(4);

                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Building").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Unit").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Floor").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Type").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Sq Ft").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Status").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Allottee / Contact").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Updated").FontColor(Colors.White).Bold();
                            });

                            if (model.Flats.Count == 0)
                            {
                                table.Cell().ColumnSpan(8).Padding(8).AlignCenter().Text("No flat inventory updates matched this period.");
                            }
                            else
                            {
                                var alt = false;
                                foreach (var f in model.Flats)
                                {
                                    var bg = alt ? Colors.Grey.Lighten4 : Colors.White;
                                    alt = !alt;
                                    table.Cell().Background(bg).Padding(3).Text(f.BuildingName);
                                    table.Cell().Background(bg).Padding(3).Text(f.UnitNumber).Bold();
                                    table.Cell().Background(bg).Padding(3).Text(f.FloorLabel);
                                    table.Cell().Background(bg).Padding(3).Text(f.UnitType);
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text(f.AreaSqFt?.ToString("N0") ?? "-");
                                    table.Cell().Background(bg).Padding(3).Text(f.AvailabilityStatus);
                                    table.Cell().Background(bg).Padding(3).Text(f.AllotteeSummary);
                                    table.Cell().Background(bg).Padding(3).Text(ShortDate(f.UpdatedAt));
                                }
                            }
                        });

                        // 3. Building Materials Stock
                        col.Item().Text($"3. Construction Materials Stock ({model.Materials.Count})").FontSize(10.5f).Bold().FontColor(Colors.Green.Darken3);
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(columns =>
                            {
                                columns.RelativeColumn(2.1f);
                                columns.RelativeColumn(1.3f);
                                columns.RelativeColumn(1.7f);
                                columns.RelativeColumn(1.1f);
                                columns.RelativeColumn(1.1f);
                                columns.RelativeColumn(1f);
                                columns.RelativeColumn(1.1f);
                            });

                            static IContainer HeaderCell(IContainer c) =>
                                c.Background(Colors.BlueGrey.Darken4).Padding(4);

                            table.Header(h =>
                            {
                                h.Cell().Element(HeaderCell).Text("Material Name").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Category").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Site / Store").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("In Stock").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).AlignRight().Text("Reorder Lvl").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Health").FontColor(Colors.White).Bold();
                                h.Cell().Element(HeaderCell).Text("Updated").FontColor(Colors.White).Bold();
                            });

                            if (model.Materials.Count == 0)
                            {
                                table.Cell().ColumnSpan(7).Padding(8).AlignCenter().Text("No building material updates matched this period.");
                            }
                            else
                            {
                                var alt = false;
                                foreach (var m in model.Materials)
                                {
                                    var bg = alt ? Colors.Grey.Lighten4 : Colors.White;
                                    alt = !alt;
                                    table.Cell().Background(bg).Padding(3).Text(m.MaterialName);
                                    table.Cell().Background(bg).Padding(3).Text(m.Category);
                                    table.Cell().Background(bg).Padding(3).Text(m.SiteName);
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text($"{m.QuantityInStock:N2} {m.Unit}");
                                    table.Cell().Background(bg).Padding(3).AlignRight().Text($"{m.ReorderLevel:N2} {m.Unit}");
                                    table.Cell().Background(bg).Padding(3).Text(m.IsLowStock ? "LOW STOCK" : "Healthy");
                                    table.Cell().Background(bg).Padding(3).Text(ShortDate(m.LastUpdatedAt));
                                }
                            }
                        });
                    });

                    page.Footer().AlignCenter().Text(x =>
                    {
                        x.Span("Recent Living Ltd — Inventory & Materials Control Report | Page ");
                        x.CurrentPageNumber();
                        x.Span(" of ");
                        x.TotalPages();
                    });
                });
            });

            return pdf.GeneratePdf();
        }
    }

    public record FinanceReportCategoryRow(string Label, int AccountCount, decimal TotalCredit, decimal TotalDebit, decimal NetBalance);
    public record FinanceReportProjectRow(string BuildingName, decimal PayableBilled, decimal PayablePaid, decimal PayableNet, decimal SalaryDisbursed, int VoucherCount);
    public record FinanceReportAccountRow(string AccountCode, string AccountName, string Category, string SiteOrCompany, decimal TotalCredit, decimal TotalDebit, decimal Balance);
    public record FinanceReportVoucherRow(DateTime EntryDate, string VoucherNo, string AccountName, string Description, string PaymentMethod, decimal CreditAmount, decimal DebitAmount);

    public class FinanceReportPdfModel
    {
        public string PeriodLabel { get; set; } = "All Periods";
        public string FilterSummary { get; set; } = "All Companies";
        public List<FinanceReportCategoryRow> Categories { get; set; } = new();
        public List<FinanceReportProjectRow> ProjectBreakdown { get; set; } = new();
        public List<FinanceReportAccountRow> Accounts { get; set; } = new();
        public List<FinanceReportVoucherRow> Vouchers { get; set; } = new();
    }

    public record InventoryReportBuildingRow(string Name, string SisterConcern, string PropertyType, string StatusText, int FlatCount, int AvailableFlats, int SoldFlats, int MaterialCount, int LowStockMaterials);
    public record InventoryReportFlatRow(string BuildingName, string UnitNumber, string FloorLabel, string UnitType, int? AreaSqFt, string AvailabilityStatus, string AllotteeSummary, DateTime UpdatedAt);
    public record InventoryReportMaterialRow(string MaterialName, string Category, string SiteName, decimal QuantityInStock, decimal ReorderLevel, string Unit, bool IsLowStock, DateTime LastUpdatedAt);

    public class InventoryReportPdfModel
    {
        public string PeriodLabel { get; set; } = "All Time";
        public string FilterSummary { get; set; } = "All Sites";
        public int TotalBuildings { get; set; }
        public int AvailableFlats { get; set; }
        public int SoldFlats { get; set; }
        public int TotalFlatSqFt { get; set; }
        public int LowStockCount { get; set; }
        public List<InventoryReportBuildingRow> Buildings { get; set; } = new();
        public List<InventoryReportFlatRow> Flats { get; set; } = new();
        public List<InventoryReportMaterialRow> Materials { get; set; } = new();
    }
}
