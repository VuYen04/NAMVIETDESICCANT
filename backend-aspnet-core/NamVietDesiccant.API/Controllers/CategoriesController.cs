using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using System.ComponentModel.DataAnnotations;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/categories")]
    public class CategoriesController : ControllerBase
    {
        private readonly NamVietDbContext _context;

        public CategoriesController(NamVietDbContext context)
        {
            _context = context;
        }

        // GET: api/categories
	[AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var categories = await _context.Categories
                .AsNoTracking()
                .OrderBy(c => c.OrderIndex)
                .ThenBy(c => c.Name)
                .Select(c => new
                {
                    c.CategoryId,
                    c.CategoryCode,
                    c.Name,
                    c.Slug,
                    c.Description,
                    c.IconName,
                    c.OrderIndex,
                    c.IsActive,
                    c.CreatedAt,
                    c.UpdatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                message = "Lấy danh sách danh mục thành công.",
                data = categories
            });
        }

        // GET: api/categories/1
	[AllowAnonymous]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var category = await _context.Categories
                .AsNoTracking()
                .Where(c => c.CategoryId == id)
                .Select(c => new
                {
                    c.CategoryId,
                    c.CategoryCode,
                    c.Name,
                    c.Slug,
                    c.Description,
                    c.IconName,
                    c.OrderIndex,
                    c.IsActive,
                    c.CreatedAt,
                    c.UpdatedAt
                })
                .FirstOrDefaultAsync();

            if (category == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy danh mục."
                });
            }

            return Ok(new
            {
                success = true,
                data = category
            });
        }

        // POST: api/categories
	[Authorize(Roles = "ADMIN")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] CategoryCreateRequest request)
        {
            var code = request.CategoryCode.Trim();
            var name = request.Name.Trim();
            var slug = request.Slug.Trim();

            if (await _context.Categories.AnyAsync(
                c => c.CategoryCode == code))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Mã danh mục đã tồn tại."
                });
            }

            if (await _context.Categories.AnyAsync(
                c => c.Slug == slug))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Slug danh mục đã tồn tại."
                });
            }

            var category = new Category
            {
                CategoryCode = code,
                Name = name,
                Slug = slug,
                Description = request.Description,
                IconName = request.IconName,
                OrderIndex = request.OrderIndex,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.Categories.Add(category);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = category.CategoryId },
                new
                {
                    success = true,
                    message = "Tạo danh mục thành công.",
                    data = new
                    {
                        category.CategoryId,
                        category.CategoryCode,
                        category.Name,
                        category.Slug,
                        category.Description,
                        category.IconName,
                        category.OrderIndex,
                        category.IsActive,
                        category.CreatedAt
                    }
                });
        }

        // PUT: api/categories/1
	[Authorize(Roles = "ADMIN")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id,
            [FromBody] CategoryUpdateRequest request)
        {
            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.CategoryId == id);

            if (category == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy danh mục."
                });
            }

            var code = request.CategoryCode.Trim();
            var slug = request.Slug.Trim();

            if (await _context.Categories.AnyAsync(
                c => c.CategoryCode == code &&
                     c.CategoryId != id))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Mã danh mục đã được sử dụng."
                });
            }

            if (await _context.Categories.AnyAsync(
                c => c.Slug == slug &&
                     c.CategoryId != id))
            {
                return Conflict(new
                {
                    success = false,
                    message = "Slug đã được sử dụng."
                });
            }

            category.CategoryCode = code;
            category.Name = request.Name.Trim();
            category.Slug = slug;
            category.Description = request.Description;
            category.IconName = request.IconName;
            category.OrderIndex = request.OrderIndex;
            category.IsActive = request.IsActive;
            category.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Cập nhật danh mục thành công."
            });
        }

        // DELETE: api/categories/1
	[Authorize(Roles = "ADMIN")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var category = await _context.Categories
                .FirstOrDefaultAsync(c => c.CategoryId == id);

            if (category == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy danh mục."
                });
            }

            var hasProducts = await _context.Products
                .AnyAsync(p => p.CategoryId == id);

            if (hasProducts)
            {
                return Conflict(new
                {
                    success = false,
                    message = "Không thể xóa danh mục đang có sản phẩm. Hãy chuyển sản phẩm sang danh mục khác hoặc ngừng kích hoạt danh mục."
                });
            }

            _context.Categories.Remove(category);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Xóa danh mục thành công."
            });
        }
    }

    public class CategoryCreateRequest
    {
        [Required, StringLength(50)]
        public string CategoryCode { get; set; } = string.Empty;

        [Required, StringLength(200)]
        public string Name { get; set; } = string.Empty;

        [Required, StringLength(250)]
        public string Slug { get; set; } = string.Empty;

        public string? Description { get; set; }

        [StringLength(50)]
        public string? IconName { get; set; }

        public int OrderIndex { get; set; } = 1;

        public bool IsActive { get; set; } = true;
    }

    public class CategoryUpdateRequest : CategoryCreateRequest
    {
    }
}
