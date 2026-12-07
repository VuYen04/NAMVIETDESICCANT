using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using System.ComponentModel.DataAnnotations;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/products")]
    public class ProductsController : ControllerBase
    {
        private readonly NamVietDbContext _context;

        public ProductsController(NamVietDbContext context)
        {
            _context = context;
        }

        // GET: api/products
        // GET: api/products?categoryId=1
        // GET: api/products?keyword=silica
        // GET: api/products?isActive=true
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] int? categoryId,
            [FromQuery] string? keyword,
            [FromQuery] bool? isActive)
        {
            var query = _context.Products
                .AsNoTracking()
                .AsQueryable();

            if (categoryId.HasValue)
            {
                query = query.Where(p => p.CategoryId == categoryId.Value);
            }

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                var search = keyword.Trim();

                query = query.Where(p =>
                    p.Name.Contains(search) ||
                    p.ProductCode.Contains(search));
            }

                        // Khách chưa đăng nhập chỉ được xem sản phẩm đang hoạt động
            if (!User.IsInRole("ADMIN"))
            {
                query = query.Where(p => p.IsActive);
            }
            else if (isActive.HasValue)
            {
                // ADMIN có thể lọc sản phẩm đang hoạt động hoặc đã ẩn
                query = query.Where(p => p.IsActive == isActive.Value);
            }

            var products = await query
                .OrderByDescending(p => p.CreatedAt)
                .Select(p => new
                {
                    p.ProductId,
                    p.CategoryId,
                    CategoryName = p.Category != null
                        ? p.Category.Name : null,
                    p.ProductCode,
                    p.Name,
                    p.Slug,
                    p.ShortDescription,
                    p.ImageUrl,
                    p.BasePrice,
                    p.PriceUnit,
                    p.StockStatus,
                    p.StockQuantityNote,
                    p.IsFeatured,
                    p.IsActive,
                    p.CreatedAt,
                    p.UpdatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                message = "Lấy danh sách sản phẩm thành công.",
                total = products.Count,
                data = products
            });
        }

                // GET: api/products/1
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var productQuery = _context.Products
                .AsNoTracking()
                .Where(p => p.ProductId == id);

            // Khách chưa đăng nhập không được xem sản phẩm đã ẩn
            if (!User.IsInRole("ADMIN"))
            {
                productQuery = productQuery.Where(p => p.IsActive);
            }

            var product = await productQuery
                .Select(p => new
                {
                    p.ProductId,
                    p.CategoryId,
                    CategoryName = p.Category != null
                        ? p.Category.Name : null,
                    p.ProductCode,
                    p.Name,
                    p.Slug,
                    p.ShortDescription,
                    p.Description,
                    p.ImageUrl,
                    p.BasePrice,
                    p.PriceUnit,
                    p.StockStatus,
                    p.StockQuantityNote,
                    p.StorageInstructions,
                    p.IsFeatured,
                    p.IsActive,
                    p.CreatedAt,
                    p.UpdatedAt,

                    TechnicalSpecs = p.TechnicalSpecs
                        .OrderBy(s => s.SpecId)
                        .Select(s => new
                        {
                            s.SpecId,
                            s.PropertyName,
                            s.PropertyValue
                        }),

                    Prices = p.Prices
                        .OrderBy(s => s.MinQuantity)
                        .Select(s => new
                        {
                            s.PriceId,
                            s.TierName,
                            s.MinQuantity,
                            s.MaxQuantity,
                            s.Unit,
                            s.Price,
                            s.Note
                        })
                })
                .FirstOrDefaultAsync();

            if (product == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy sản phẩm."
                });
            }

            return Ok(new
            {
                success = true,
                data = product
            });
        }

        // POST: api/products
	[Authorize(Roles = "ADMIN")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] ProductCreateRequest request)
        {
            if (request.BasePrice.HasValue &&
                request.BasePrice.Value < 0)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Giá sản phẩm không được âm."
                });
            }

            var code = request.ProductCode.Trim();
            var name = request.Name.Trim();
            var slug = request.Slug.Trim();

            var categoryExists = await _context.Categories
                .AnyAsync(c => c.CategoryId == request.CategoryId);

            if (!categoryExists)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Danh mục sản phẩm không tồn tại."
                });
            }

            if (await _context.Products.AnyAsync(
                p => p.ProductCode == code))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Mã sản phẩm đã tồn tại."
                });
            }

            if (await _context.Products.AnyAsync(
                p => p.Slug == slug))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Slug sản phẩm đã tồn tại."
                });
            }

            var product = new Product
            {
                CategoryId = request.CategoryId,
                ProductCode = code,
                Name = name,
                Slug = slug,
                ShortDescription = request.ShortDescription?.Trim(),
                Description = request.Description,
                ImageUrl = request.ImageUrl.Trim(),
                BasePrice = request.BasePrice,
                PriceUnit = request.PriceUnit.Trim(),
                StockStatus = request.StockStatus.Trim(),
                StockQuantityNote = request.StockQuantityNote,
                StorageInstructions = request.StorageInstructions,
                IsFeatured = request.IsFeatured,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.Products.Add(product);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = product.ProductId },
                new
                {
                    success = true,
                    message = "Tạo sản phẩm thành công.",
                    data = new
                    {
                        product.ProductId,
                        product.ProductCode,
                        product.Name,
                        product.CategoryId,
                        product.Slug,
                        product.BasePrice,
                        product.CreatedAt
                    }
                });
        }

        // PUT: api/products/1
	[Authorize(Roles = "ADMIN")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] ProductUpdateRequest request)
        {
            var product = await _context.Products
                .FirstOrDefaultAsync(p => p.ProductId == id);

            if (product == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy sản phẩm."
                });
            }

            if (request.BasePrice.HasValue &&
                request.BasePrice.Value < 0)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Giá sản phẩm không được âm."
                });
            }

            var categoryExists = await _context.Categories
                .AnyAsync(c => c.CategoryId == request.CategoryId);

            if (!categoryExists)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Danh mục sản phẩm không tồn tại."
                });
            }

            var code = request.ProductCode.Trim();
            var slug = request.Slug.Trim();

            if (await _context.Products.AnyAsync(
                p => p.ProductCode == code &&
                     p.ProductId != id))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Mã sản phẩm đã được sử dụng."
                });
            }

            if (await _context.Products.AnyAsync(
                p => p.Slug == slug &&
                     p.ProductId != id))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Slug sản phẩm đã được sử dụng."
                });
            }

            product.CategoryId = request.CategoryId;
            product.ProductCode = code;
            product.Name = request.Name.Trim();
            product.Slug = slug;
            product.ShortDescription = request.ShortDescription?.Trim();
            product.Description = request.Description;
            product.ImageUrl = request.ImageUrl.Trim();
            product.BasePrice = request.BasePrice;
            product.PriceUnit = request.PriceUnit.Trim();
            product.StockStatus = request.StockStatus.Trim();
            product.StockQuantityNote = request.StockQuantityNote;
            product.StorageInstructions = request.StorageInstructions;
            product.IsFeatured = request.IsFeatured;
            product.IsActive = request.IsActive;
            product.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Cập nhật sản phẩm thành công."
            });
        }

        // DELETE: api/products/1
	[Authorize(Roles = "ADMIN")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var product = await _context.Products
                .FirstOrDefaultAsync(p => p.ProductId == id);

            if (product == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy sản phẩm."
                });
            }

            // Không xóa sản phẩm đã được sử dụng trong báo giá
            var hasQuotationItems = await _context.QuotationItems
                .AnyAsync(q => q.ProductId == id);

            if (hasQuotationItems)
            {
                return Conflict(new
                {
                    success = false,
                    message = "Không thể xóa sản phẩm đã được sử dụng trong yêu cầu báo giá. Hãy ngừng kích hoạt sản phẩm."
                });
            }

            // Xóa thông số kỹ thuật và bảng giá liên quan
            var technicalSpecs = await _context.ProductTechnicalSpecs
                .Where(s => s.ProductId == id)
                .ToListAsync();

            var prices = await _context.ProductPrices
                .Where(p => p.ProductId == id)
                .ToListAsync();

            _context.ProductTechnicalSpecs.RemoveRange(technicalSpecs);
            _context.ProductPrices.RemoveRange(prices);
            _context.Products.Remove(product);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Xóa sản phẩm thành công."
            });
        }
    }

    // REQUEST DTOs

    public class ProductCreateRequest
    {
        [Required]
        public int CategoryId { get; set; }

        [Required, StringLength(50)]
        public string ProductCode { get; set; } = string.Empty;

        [Required, StringLength(255)]
        public string Name { get; set; } = string.Empty;

        [Required, StringLength(300)]
        public string Slug { get; set; } = string.Empty;

        [StringLength(500)]
        public string? ShortDescription { get; set; }

        public string? Description { get; set; }

        [Required, StringLength(500)]
        public string ImageUrl { get; set; } = string.Empty;

        public decimal? BasePrice { get; set; }

        [StringLength(50)]
        public string PriceUnit { get; set; } = "kg";

        [StringLength(50)]
        public string StockStatus { get; set; } = "in_stock";

        public string? StockQuantityNote { get; set; }

        public string? StorageInstructions { get; set; }

        public bool IsFeatured { get; set; } = false;

        public bool IsActive { get; set; } = true;
    }

    public class ProductUpdateRequest : ProductCreateRequest
    {
    }
}
