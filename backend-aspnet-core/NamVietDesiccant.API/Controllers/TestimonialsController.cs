using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/testimonials")]
    public class TestimonialsController : ControllerBase
    {
        private readonly NamVietDbContext _db;

        public TestimonialsController(NamVietDbContext db)
        {
            _db = db;
        }

        [AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] bool all = false)
        {
            var query = _db.CustomerTestimonials.AsNoTracking().AsQueryable();
            if (!all || !User.IsInRole("ADMIN")) query = query.Where(item => item.IsDisplayed);
            var items = await query.OrderByDescending(item => item.CreatedAt).ToListAsync();
            return Ok(new { success = true, data = items.Select(ToResponse) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] TestimonialRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.CustomerName) || string.IsNullOrWhiteSpace(request.Feedback))
                return BadRequest(new { success = false, message = "Tên khách hàng và nội dung đánh giá là bắt buộc." });
            if (request.Rating < 1 || request.Rating > 5)
                return BadRequest(new { success = false, message = "Điểm đánh giá phải từ 1 đến 5." });

            var item = new CustomerTestimonialRecord
            {
                CustomerName = request.CustomerName.Trim(),
                CompanyName = request.CompanyName?.Trim() ?? string.Empty,
                Position = request.Position?.Trim() ?? string.Empty,
                Industry = request.Industry?.Trim() ?? string.Empty,
                Feedback = request.Feedback.Trim(),
                Rating = request.Rating ?? 5,
                IsDisplayed = request.IsDisplayed ?? true
            };
            _db.CustomerTestimonials.Add(item);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, data = ToResponse(item) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] TestimonialRequest request)
        {
            var item = await _db.CustomerTestimonials.FindAsync(id);
            if (item == null) return NotFound(new { success = false, message = "Không tìm thấy đánh giá." });
            if (request.CustomerName != null) item.CustomerName = request.CustomerName.Trim();
            if (request.CompanyName != null) item.CompanyName = request.CompanyName.Trim();
            if (request.Position != null) item.Position = request.Position.Trim();
            if (request.Industry != null) item.Industry = request.Industry.Trim();
            if (request.Feedback != null) item.Feedback = request.Feedback.Trim();
            if (request.Rating.HasValue)
            {
                if (request.Rating.Value < 1 || request.Rating.Value > 5)
                    return BadRequest(new { success = false, message = "Điểm đánh giá phải từ 1 đến 5." });
                item.Rating = request.Rating.Value;
            }
            if (request.IsDisplayed.HasValue) item.IsDisplayed = request.IsDisplayed.Value;
            await _db.SaveChangesAsync();
            return Ok(new { success = true, data = ToResponse(item) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var item = await _db.CustomerTestimonials.FindAsync(id);
            if (item == null) return NotFound(new { success = false, message = "Không tìm thấy đánh giá." });
            _db.CustomerTestimonials.Remove(item);
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        private static object ToResponse(CustomerTestimonialRecord item) => new
        {
            id = item.TestimonialId.ToString(),
            item.CustomerName,
            item.CompanyName,
            item.Position,
            item.Industry,
            item.Feedback,
            item.Rating,
            item.IsDisplayed,
            item.CreatedAt
        };

        public class TestimonialRequest
        {
            public string? CustomerName { get; set; }
            public string? CompanyName { get; set; }
            public string? Position { get; set; }
            public string? Industry { get; set; }
            public string? Feedback { get; set; }
            public int? Rating { get; set; } = 5;
            public bool? IsDisplayed { get; set; } = true;
        }
    }
}
