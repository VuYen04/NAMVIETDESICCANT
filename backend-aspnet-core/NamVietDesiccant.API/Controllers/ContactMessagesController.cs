using PhoneNumbers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.DTOs.ContactMessages;
using NamVietDesiccant.API.Models;
using Microsoft.AspNetCore.RateLimiting;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/contact-messages")]
    public class ContactMessagesController : ControllerBase
    {
        private readonly NamVietDbContext _context;

        public ContactMessagesController(NamVietDbContext context)
        {
            _context = context;
        }

        // POST: api/contact-messages
// Khách hàng gửi tin nhắn liên hệ
[AllowAnonymous]
[EnableRateLimiting("ContactMessages")]
[HttpPost]
public async Task<IActionResult> Create(
    [FromBody] CreateContactMessageRequest request)
{
    // Chuẩn hóa số điện thoại về định dạng quốc tế E.164
    var phoneUtil = PhoneNumberUtil.GetInstance();

    var phoneInput = request.Phone.Trim();

    var phoneRegion = phoneInput.StartsWith("+")
        ? null
        : "VN";

    var parsedPhone = phoneUtil.Parse(phoneInput, phoneRegion);

    var normalizedPhone = phoneUtil.Format(
        parsedPhone,
        PhoneNumberFormat.E164
    );

    // Tạo tin nhắn liên hệ
    var message = new ContactMessage
    {
        FullName = request.FullName.Trim(),
        CompanyName = string.IsNullOrWhiteSpace(request.CompanyName)
            ? null
            : request.CompanyName.Trim(),
        Phone = normalizedPhone,
        Email = request.Email.Trim(),
        Subject = request.Subject.Trim(),
        Message = request.Message.Trim(),
        Status = "moi",
        CreatedAt = DateTime.UtcNow
    };

    _context.ContactMessages.Add(message);
    await _context.SaveChangesAsync();

    return CreatedAtAction(
        nameof(GetById),
        new { id = message.MessageId },
        new
        {
            success = true,
            message = "Gửi thông tin liên hệ thành công.",
            data = new
            {
                message.MessageId,
                message.Status,
                message.CreatedAt
            }
        });
}


        
// GET: api/contact-messages
// ADMIN xem danh sách tin nhắn có phân trang và lọc trạng thái
[Authorize(Roles = "ADMIN")]
[HttpGet]
public async Task<IActionResult> GetAll(
    [FromQuery] string? status = null,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 10)
{
    // Kiểm tra tham số phân trang
    if (page < 1)
    {
        return BadRequest(new
        {
            success = false,
            message = "Page phải lớn hơn hoặc bằng 1."
        });
    }

    if (pageSize < 1 || pageSize > 100)
    {
        return BadRequest(new
        {
            success = false,
            message = "PageSize phải nằm trong khoảng từ 1 đến 100."
        });
    }

    var query = _context.ContactMessages
        .AsNoTracking()
        .AsQueryable();

    // Lọc theo trạng thái nếu có
    if (!string.IsNullOrWhiteSpace(status))
    {
        query = query.Where(m => m.Status == status.Trim());
    }

    // Đếm tổng số bản ghi sau khi lọc
    var total = await query.CountAsync();

    // Tính tổng số trang
    var totalPages = (int)Math.Ceiling(
        total / (double)pageSize
    );

    // Lấy dữ liệu theo trang
    var messages = await query
        .OrderByDescending(m => m.CreatedAt)
        .ThenByDescending(m => m.MessageId)
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .Select(m => new
        {
            m.MessageId,
            m.FullName,
            m.CompanyName,
            m.Phone,
            m.Email,
            m.Subject,
            m.Status,
            m.CreatedAt
        })
        .ToListAsync();

    return Ok(new
    {
        success = true,
        total,
        page,
        pageSize,
        totalPages,
        data = messages
    });
}

        // GET: api/contact-messages/{id}
        // ADMIN xem chi tiết tin nhắn
        [Authorize(Roles = "ADMIN")]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var message = await _context.ContactMessages
                .AsNoTracking()
                .Where(m => m.MessageId == id)
                .Select(m => new
                {
                    m.MessageId,
                    m.FullName,
                    m.CompanyName,
                    m.Phone,
                    m.Email,
                    m.Subject,
                    m.Message,
                    m.Status,
                    m.CreatedAt
                })
                .FirstOrDefaultAsync();

            if (message == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy tin nhắn liên hệ."
                });
            }

            return Ok(new
            {
                success = true,
                data = message
            });
        }

        // PUT: api/contact-messages/{id}/status
        // ADMIN cập nhật trạng thái tin nhắn
        [Authorize(Roles = "ADMIN")]
        [HttpPut("{id:int}/status")]
        public async Task<IActionResult> UpdateStatus(
            int id,
            [FromBody] UpdateContactMessageStatusRequest request)
        {
            var message = await _context.ContactMessages
                .FirstOrDefaultAsync(m => m.MessageId == id);

            if (message == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy tin nhắn liên hệ."
                });
            }

            var allowedStatuses = new[]
            {
                "moi",
                "dang_xu_ly",
                "da_phan_hoi",
                "da_dong"
            };

            var newStatus = request.Status?.Trim();

            if (string.IsNullOrWhiteSpace(newStatus) ||
                !allowedStatuses.Contains(newStatus))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Trạng thái không hợp lệ.",
                    allowedStatuses
                });
            }

            message.Status = newStatus;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Cập nhật trạng thái tin nhắn thành công.",
                data = new
                {
                    message.MessageId,
                    message.Status,
                    message.CreatedAt
                }
            });
        }

        // DELETE: api/contact-messages/{id}
        // ADMIN xóa tin nhắn
        [Authorize(Roles = "ADMIN")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var message = await _context.ContactMessages
                .FirstOrDefaultAsync(m => m.MessageId == id);

            if (message == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy tin nhắn liên hệ."
                });
            }

            _context.ContactMessages.Remove(message);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                message = "Xóa tin nhắn liên hệ thành công."
            });
        }
    }

    // DTO: ADMIN cập nhật trạng thái tin nhắn
    public class UpdateContactMessageStatusRequest
    {
        [System.ComponentModel.DataAnnotations.Required]
        [System.ComponentModel.DataAnnotations.StringLength(50)]
        public string Status { get; set; } = string.Empty;
    }
}

