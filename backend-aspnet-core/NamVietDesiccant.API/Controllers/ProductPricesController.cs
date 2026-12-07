using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using System.ComponentModel.DataAnnotations;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/products/{productId:int}/prices")]
    public class ProductPricesController : ControllerBase
    {
        private readonly NamVietDbContext _context;

        public ProductPricesController(NamVietDbContext context)
        {
            _context = context;
        }

        [AllowAnonymous]
        [HttpGet("~/api/prices")]
        public async Task<IActionResult> GetAllPrices()
        {
            var prices = await _context.ProductPrices
                .AsNoTracking()
                .Where(price => price.Product != null && price.Product.IsActive)
                .OrderBy(price => price.ProductId)
                .ThenBy(price => price.MinQuantity)
                .Select(price => new
                {
                    id = price.PriceId.ToString(),
                    productId = price.ProductId.ToString(),
                    price.TierName,
                    price.MinQuantity,
                    price.MaxQuantity,
                    price.Unit,
                    price.Price,
                    price.Note
                })
                .ToListAsync();
            return Ok(new { success = true, data = prices });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPost("~/api/prices")]
        public async Task<IActionResult> CreateGlobal([FromBody] GlobalProductPriceRequest request)
        {
            var productExists = await _context.Products.AnyAsync(product => product.ProductId == request.ProductId);
            if (!productExists)
                return NotFound(new { success = false, message = "Không tìm thấy sản phẩm." });
            var error = ValidateRequest(request);
            if (error != null) return BadRequest(new { success = false, message = error });

            var price = new ProductPrice
            {
                ProductId = request.ProductId,
                TierName = request.TierName.Trim(),
                MinQuantity = request.MinQuantity,
                MaxQuantity = request.MaxQuantity,
                Unit = request.Unit.Trim(),
                Price = request.Price,
                Note = request.Note?.Trim()
            };
            _context.ProductPrices.Add(price);
            await _context.SaveChangesAsync();
            return Ok(new { success = true, data = ToResponse(price) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPut("~/api/prices/{priceId:int}")]
        public async Task<IActionResult> UpdateGlobal(int priceId, [FromBody] ProductPriceRequest request)
        {
            var price = await _context.ProductPrices.FindAsync(priceId);
            if (price == null) return NotFound(new { success = false, message = "Không tìm thấy mức giá." });
            var error = ValidateRequest(request);
            if (error != null) return BadRequest(new { success = false, message = error });
            price.TierName = request.TierName.Trim();
            price.MinQuantity = request.MinQuantity;
            price.MaxQuantity = request.MaxQuantity;
            price.Unit = request.Unit.Trim();
            price.Price = request.Price;
            price.Note = request.Note?.Trim();
            await _context.SaveChangesAsync();
            return Ok(new { success = true, data = ToResponse(price) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpDelete("~/api/prices/{priceId:int}")]
        public async Task<IActionResult> DeleteGlobal(int priceId)
        {
            var price = await _context.ProductPrices.FindAsync(priceId);
            if (price == null) return NotFound(new { success = false, message = "Không tìm thấy mức giá." });
            _context.ProductPrices.Remove(price);
            await _context.SaveChangesAsync();
            return Ok(new { success = true });
        }

        // GET: api/products/1/prices
        [HttpGet]
        public async Task<IActionResult> GetAll(int productId)
        {
            var productExists = await _context.Products
    .AnyAsync(p =>
        p.ProductId == productId &&
        (User.IsInRole("ADMIN") || p.IsActive));

            if (!productExists)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy sản phẩm."
                });
            }

            var prices = await _context.ProductPrices
                .AsNoTracking()
                .Where(p => p.ProductId == productId)
                .OrderBy(p => p.MinQuantity)
                .Select(p => new
                {
                    p.PriceId,
                    p.ProductId,
                    p.TierName,
                    p.MinQuantity,
                    p.MaxQuantity,
                    p.Unit,
                    p.Price,
                    p.Note
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                total = prices.Count,
                data = prices
            });
        }

        // POST: api/products/1/prices
	[Authorize(Roles = "ADMIN")]
        [HttpPost]
        public async Task<IActionResult> Create(
            int productId,
            [FromBody] ProductPriceRequest request)
        {
            var productExists = await _context.Products
                .AnyAsync(p => p.ProductId == productId);

            if (!productExists)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy sản phẩm."
                });
            }

            var validationError = ValidateRequest(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    success = false,
                    message = validationError
                });
            }

            var price = new ProductPrice
            {
                ProductId = productId,
                TierName = request.TierName.Trim(),
                MinQuantity = request.MinQuantity,
                MaxQuantity = request.MaxQuantity,
                Unit = request.Unit.Trim(),
                Price = request.Price,
                Note = request.Note?.Trim()
            };

            _context.ProductPrices.Add(price);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetAll),
                new { productId },
                new
                {
                    success = true,
                    message = "Thêm mức giá thành công.",
                    data = new
                    {
                        price.PriceId,
                        price.ProductId,
                        price.TierName,
                        price.MinQuantity,
                        price.MaxQuantity,
                        price.Unit,
                        price.Price,
                        price.Note
                    }
                });
        }

        // PUT: api/products/1/prices/1
	[Authorize(Roles = "ADMIN")]
        [HttpPut("{priceId:int}")]
        public async Task<IActionResult> Update(
            int productId,
            int priceId,
            [FromBody] ProductPriceRequest request)
        {
            var price = await _context.ProductPrices
                .FirstOrDefaultAsync(p =>
                    p.PriceId == priceId &&
                    p.ProductId == productId);

            if (price == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy mức giá thuộc sản phẩm này."
                });
            }

            var validationError = ValidateRequest(request);

            if (validationError != null)
            {
                return BadRequest(new
                {
                    success = false,
                    message = validationError
                });
            }

            price.TierName = request.TierName.Trim();
            price.MinQuantity = request.MinQuantity;
            price.MaxQuantity = request.MaxQuantity;
            price.Unit = request.Unit.Trim();
            price.Price = request.Price;
            price.Note = request.Note?.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Cập nhật mức giá thành công.",
                data = new
                {
                    price.PriceId,
                    price.ProductId,
                    price.TierName,
                    price.MinQuantity,
                    price.MaxQuantity,
                    price.Unit,
                    price.Price,
                    price.Note
                }
            });
        }

        // DELETE: api/products/1/prices/1
	[Authorize(Roles = "ADMIN")]
        [HttpDelete("{priceId:int}")]
        public async Task<IActionResult> Delete(
            int productId,
            int priceId)
        {
            var price = await _context.ProductPrices
                .FirstOrDefaultAsync(p =>
                    p.PriceId == priceId &&
                    p.ProductId == productId);

            if (price == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy mức giá thuộc sản phẩm này."
                });
            }

            _context.ProductPrices.Remove(price);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Xóa mức giá thành công."
            });
        }

        // Validate dữ liệu trước khi thêm hoặc cập nhật
        private static string? ValidateRequest(
            ProductPriceRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.TierName))
            {
                return "Tên mức giá không được để trống.";
            }

            if (string.IsNullOrWhiteSpace(request.Unit))
            {
                return "Đơn vị tính không được để trống.";
            }

            if (request.MinQuantity < 1)
            {
                return "Số lượng tối thiểu phải lớn hơn hoặc bằng 1.";
            }

            if (request.MaxQuantity.HasValue &&
                request.MaxQuantity.Value < request.MinQuantity)
            {
                return "Số lượng tối đa không được nhỏ hơn số lượng tối thiểu.";
            }

            if (request.Price.HasValue &&
                request.Price.Value < 0)
            {
                return "Giá sản phẩm không được âm.";
            }

            return null;
        }

        private static object ToResponse(ProductPrice price) => new
        {
            id = price.PriceId.ToString(),
            productId = price.ProductId.ToString(),
            price.TierName,
            price.MinQuantity,
            price.MaxQuantity,
            price.Unit,
            price.Price,
            price.Note
        };
    }

    // REQUEST DTO

    public class ProductPriceRequest
    {
        [Required]
        [StringLength(150)]
        public string TierName { get; set; } = string.Empty;

        [Range(1, int.MaxValue)]
        public int MinQuantity { get; set; } = 1;

        public int? MaxQuantity { get; set; }

        [Required]
        [StringLength(50)]
        public string Unit { get; set; } = "kg";

        public decimal? Price { get; set; }

        public string? Note { get; set; }
    }

    public class GlobalProductPriceRequest : ProductPriceRequest
    {
        [Range(1, int.MaxValue)]
        public int ProductId { get; set; }
    }
}
