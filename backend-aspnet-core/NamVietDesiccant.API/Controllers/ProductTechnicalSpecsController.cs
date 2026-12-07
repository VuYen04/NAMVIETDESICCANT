using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using System.ComponentModel.DataAnnotations;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/products/{productId:int}/technical-specs")]
    public class ProductTechnicalSpecsController : ControllerBase
    {
        private readonly NamVietDbContext _context;

        public ProductTechnicalSpecsController(
            NamVietDbContext context)
        {
            _context = context;
        }

        // GET: api/products/1/technical-specs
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

            var specs = await _context.ProductTechnicalSpecs
                .AsNoTracking()
                .Where(s => s.ProductId == productId)
                .OrderBy(s => s.SpecId)
                .Select(s => new
                {
                    s.SpecId,
                    s.ProductId,
                    s.PropertyName,
                    s.PropertyValue
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                total = specs.Count,
                data = specs
            });
        }

        // POST: api/products/1/technical-specs
	[Authorize(Roles = "ADMIN")]
        [HttpPost]
        public async Task<IActionResult> Create(
            int productId,
            [FromBody] TechnicalSpecRequest request)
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

            var propertyName = request.PropertyName.Trim();
            var propertyValue = request.PropertyValue.Trim();

            if (string.IsNullOrWhiteSpace(propertyName) ||
                string.IsNullOrWhiteSpace(propertyValue))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Tên thông số và giá trị không được để trống."
                });
            }

            var spec = new ProductTechnicalSpec
            {
                ProductId = productId,
                PropertyName = propertyName,
                PropertyValue = propertyValue
            };

            _context.ProductTechnicalSpecs.Add(spec);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetAll),
                new { productId },
                new
                {
                    success = true,
                    message = "Thêm thông số kỹ thuật thành công.",
                    data = new
                    {
                        spec.SpecId,
                        spec.ProductId,
                        spec.PropertyName,
                        spec.PropertyValue
                    }
                });
        }

        // PUT: api/products/1/technical-specs/1
	[Authorize(Roles = "ADMIN")]
        [HttpPut("{specId:int}")]
        public async Task<IActionResult> Update(
            int productId,
            int specId,
            [FromBody] TechnicalSpecRequest request)
        {
            var spec = await _context.ProductTechnicalSpecs
                .FirstOrDefaultAsync(s =>
                    s.SpecId == specId &&
                    s.ProductId == productId);

            if (spec == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy thông số kỹ thuật thuộc sản phẩm này."
                });
            }

            var propertyName = request.PropertyName.Trim();
            var propertyValue = request.PropertyValue.Trim();

            if (string.IsNullOrWhiteSpace(propertyName) ||
                string.IsNullOrWhiteSpace(propertyValue))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Tên thông số và giá trị không được để trống."
                });
            }

            spec.PropertyName = propertyName;
            spec.PropertyValue = propertyValue;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Cập nhật thông số kỹ thuật thành công.",
                data = new
                {
                    spec.SpecId,
                    spec.ProductId,
                    spec.PropertyName,
                    spec.PropertyValue
                }
            });
        }

        // DELETE: api/products/1/technical-specs/1
	[Authorize(Roles = "ADMIN")]
        [HttpDelete("{specId:int}")]
        public async Task<IActionResult> Delete(
            int productId,
            int specId)
        {
            var spec = await _context.ProductTechnicalSpecs
                .FirstOrDefaultAsync(s =>
                    s.SpecId == specId &&
                    s.ProductId == productId);

            if (spec == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy thông số kỹ thuật thuộc sản phẩm này."
                });
            }

            _context.ProductTechnicalSpecs.Remove(spec);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Xóa thông số kỹ thuật thành công."
            });
        }
    }

    // REQUEST DTO

    public class TechnicalSpecRequest
    {
        [Required]
        [StringLength(150)]
        public string PropertyName { get; set; } = string.Empty;

        [Required]
        [StringLength(255)]
        public string PropertyValue { get; set; } = string.Empty;
    }
}
