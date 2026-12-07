using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/notifications")]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly NamVietDbContext _db;

        public NotificationsController(NamVietDbContext db)
        {
            _db = db;
        }

        [Authorize(Roles = "CUSTOMER")]
        [HttpGet("customer")]
        public async Task<IActionResult> CustomerNotifications()
        {
            var customerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var items = await _db.PortalNotifications.AsNoTracking()
                .Where(item => item.RecipientType == "customer" && item.RecipientId == customerId)
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();
            return Ok(new { success = true, data = items.Select(ToResponse) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpGet("admin")]
        public async Task<IActionResult> AdminNotifications()
        {
            var items = await _db.PortalNotifications.AsNoTracking()
                .Where(item => item.RecipientType == "admin")
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();
            return Ok(new { success = true, data = items.Select(ToResponse) });
        }

        [Authorize(Roles = "STAFF,ADMIN")]
        [HttpGet("staff")]
        public async Task<IActionResult> StaffNotifications()
        {
            var staffId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var items = await _db.PortalNotifications.AsNoTracking()
                .Where(item => item.RecipientType == "staff" &&
                    (User.IsInRole("ADMIN") || item.RecipientId == staffId))
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();
            return Ok(new { success = true, data = items.Select(ToResponse) });
        }

        [HttpPost("{id:int}/read")]
        public async Task<IActionResult> MarkRead(int id)
        {
            var item = await _db.PortalNotifications.FindAsync(id);
            if (item == null || !CanRead(item)) return NotFound(new { success = false, message = "Không tìm thấy thông báo." });
            item.IsRead = true;
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        [HttpPost("read-all")]
        public async Task<IActionResult> MarkAllRead([FromBody] MarkAllReadRequest request)
        {
            if (!string.Equals(request.RecipientType, RoleRecipientType(), StringComparison.OrdinalIgnoreCase) &&
                !(User.IsInRole("ADMIN") && request.RecipientType == "admin"))
                return Forbid();

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var items = await _db.PortalNotifications
                .Where(item => item.RecipientType == request.RecipientType &&
                    (User.IsInRole("ADMIN") || item.RecipientId == userId) && !item.IsRead)
                .ToListAsync();
            items.ForEach(item => item.IsRead = true);
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        private bool CanRead(PortalNotification item)
        {
            if (User.IsInRole("ADMIN")) return true;
            return item.RecipientType == RoleRecipientType() &&
                item.RecipientId == User.FindFirstValue(ClaimTypes.NameIdentifier);
        }

        private string RoleRecipientType()
        {
            if (User.IsInRole("CUSTOMER")) return "customer";
            if (User.IsInRole("STAFF")) return "staff";
            return "admin";
        }

        private static object ToResponse(PortalNotification item)
        {
            object? channelStatus;
            try { channelStatus = JsonSerializer.Deserialize<object>(item.ChannelStatusJson); }
            catch (JsonException) { channelStatus = new { inApp = true, email = "skipped", phoneDispatch = "logged" }; }
            return new
            {
                id = item.NotificationId.ToString(),
                item.RecipientType,
                item.RecipientId,
                item.RecipientPhone,
                item.RecipientEmail,
                item.Title,
                item.Message,
                item.Type,
                item.RelatedId,
                item.RelatedCode,
                item.IsRead,
                channelStatus,
                item.CreatedAt
            };
        }

        public class MarkAllReadRequest
        {
            public string RecipientType { get; set; } = string.Empty;
        }
    }
}
