using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using NamVietDesiccant.API.Services;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/staff")]
    public class StaffController : ControllerBase
    {
        private readonly NamVietDbContext _db;
        private readonly PasswordService _passwords;

        public StaffController(NamVietDbContext db, PasswordService passwords)
        {
            _db = db;
            _passwords = passwords;
        }

        [AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] bool all = false)
        {
            var query = _db.SalesStaffAccounts.AsNoTracking().AsQueryable();
            if (!all || !User.IsInRole("ADMIN")) query = query.Where(staff => staff.IsActive);
            var staff = await query.OrderByDescending(item => item.IsDefault).ThenBy(item => item.FullName).ToListAsync();
            return Ok(new { success = true, data = staff.Select(StaffAuthController.ToPublicStaff) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] StaffUpsertRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.FullName) ||
                string.IsNullOrWhiteSpace(request.PhoneNumber) ||
                string.IsNullOrWhiteSpace(request.Password) ||
                request.Password.Length < 8)
            {
                return BadRequest(new { success = false, message = "Họ tên, số điện thoại và mật khẩu tối thiểu 8 ký tự là bắt buộc." });
            }

            var phone = request.PhoneNumber.Trim();
            if (await _db.SalesStaffAccounts.AnyAsync(item => item.PhoneNumber == phone))
            {
                return Conflict(new { success = false, message = "Số điện thoại đã được sử dụng." });
            }

            var (hash, salt) = _passwords.HashPassword(request.Password);
            var staff = new SalesStaffAccount
            {
                FullName = request.FullName.Trim(),
                RoleTitle = request.RoleTitle?.Trim() ?? "Chuyên viên Báo giá",
                PhoneNumber = phone,
                ZaloUrl = request.ZaloUrl?.Trim(),
                Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant(),
                Region = request.Region?.Trim() ?? "Toàn quốc",
                IsActive = request.IsActive,
                IsDefault = request.IsDefault,
                PasswordHash = hash,
                Salt = salt
            };

            _db.SalesStaffAccounts.Add(staff);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, data = StaffAuthController.ToPublicStaff(staff) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] StaffUpsertRequest request)
        {
            var staff = await _db.SalesStaffAccounts.FindAsync(id);
            if (staff == null) return NotFound(new { success = false, message = "Không tìm thấy nhân viên." });

            var phone = request.PhoneNumber?.Trim();
            if (phone != null && await _db.SalesStaffAccounts.AnyAsync(item => item.PhoneNumber == phone && item.StaffId != id))
            {
                return Conflict(new { success = false, message = "Số điện thoại đã được sử dụng." });
            }

            if (request.FullName != null) staff.FullName = request.FullName.Trim();
            if (request.RoleTitle != null) staff.RoleTitle = request.RoleTitle.Trim();
            if (phone != null) staff.PhoneNumber = phone;
            if (request.ZaloUrl != null) staff.ZaloUrl = request.ZaloUrl.Trim();
            if (request.Email != null) staff.Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant();
            if (request.Region != null) staff.Region = request.Region.Trim();
            staff.IsActive = request.IsActive;
            staff.IsDefault = request.IsDefault;
            if (!string.IsNullOrWhiteSpace(request.Password))
            {
                if (request.Password.Length < 8) return BadRequest(new { success = false, message = "Mật khẩu phải có ít nhất 8 ký tự." });
                (staff.PasswordHash, staff.Salt) = _passwords.HashPassword(request.Password);
            }
            staff.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Ok(new { success = true, data = StaffAuthController.ToPublicStaff(staff) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPost("{id:int}/reset-password")]
        public async Task<IActionResult> ResetPassword(int id, [FromBody] ResetPasswordRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 8)
                return BadRequest(new { success = false, message = "Mật khẩu mới phải có ít nhất 8 ký tự." });

            var staff = await _db.SalesStaffAccounts.FindAsync(id);
            if (staff == null) return NotFound(new { success = false, message = "Không tìm thấy nhân viên." });
            (staff.PasswordHash, staff.Salt) = _passwords.HashPassword(request.NewPassword);
            staff.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Đã đặt lại mật khẩu." });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var staff = await _db.SalesStaffAccounts.FindAsync(id);
            if (staff == null) return NotFound(new { success = false, message = "Không tìm thấy nhân viên." });
            staff.IsActive = false;
            staff.IsDefault = false;
            staff.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Đã ngừng kích hoạt nhân viên." });
        }

        [Authorize(Roles = "STAFF")]
        [HttpGet("~/api/staff-portal/quotations")]
        public async Task<IActionResult> GetAssignedQuotations()
        {
            var staff = await GetCurrentStaff();
            if (staff == null) return Unauthorized(new { success = false, message = "Tài khoản nhân viên không còn hoạt động." });
            var quotations = await _db.Quotations
                .AsNoTracking()
                .Include(item => item.Items)
                .Include(item => item.StatusHistories)
                .Where(item => item.AssignedStaffId == staff.StaffId || item.AssignedStaff == staff.FullName)
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();
            return Ok(new { success = true, data = quotations.Select(QuotationResponseMapper.ToResponse) });
        }

        [Authorize(Roles = "STAFF")]
        [HttpGet("~/api/staff-portal/notifications")]
        public async Task<IActionResult> GetStaffNotifications()
        {
            var staff = await GetCurrentStaff();
            if (staff == null) return Unauthorized(new { success = false, message = "Tài khoản nhân viên không còn hoạt động." });
            var notifications = await _db.PortalNotifications
                .AsNoTracking()
                .Where(item => item.RecipientType == "staff" && (item.RecipientId == staff.StaffId.ToString() || item.RecipientPhone == staff.PhoneNumber))
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();
            return Ok(new { success = true, data = notifications.Select(ToNotificationResponse) });
        }

        [Authorize(Roles = "STAFF")]
        [HttpPut("~/api/staff-portal/quotations/{id:int}/status")]
        public async Task<IActionResult> UpdateAssignedQuotationStatus(int id, [FromBody] QuotationStatusRequest request)
        {
            var staff = await GetCurrentStaff();
            var quotation = await _db.Quotations.FindAsync(id);
            if (staff == null) return Unauthorized(new { success = false, message = "Tài khoản nhân viên không còn hoạt động." });
            if (quotation == null || (quotation.AssignedStaffId != staff.StaffId && quotation.AssignedStaff != staff.FullName))
                return NotFound(new { success = false, message = "Không tìm thấy báo giá được phân công." });
            if (!QuotationStatusRequest.IsValid(request.Status))
                return BadRequest(new { success = false, message = "Trạng thái báo giá không hợp lệ." });

            await UpdateQuotationStatus(quotation, request.Status, request.Note, staff.FullName);
            return Ok(new { success = true, data = new { id = quotation.QuotationId.ToString(), quotation.Status, quotation.UpdatedAt } });
        }

        [Authorize(Roles = "STAFF")]
        [HttpPost("~/api/staff-portal/quotations/{id:int}/reply")]
        public async Task<IActionResult> ReplyToQuotation(int id, [FromBody] QuotationReplyRequest request)
        {
            var staff = await GetCurrentStaff();
            var quotation = await _db.Quotations.FindAsync(id);
            if (staff == null) return Unauthorized(new { success = false, message = "Tài khoản nhân viên không còn hoạt động." });
            if (quotation == null || (quotation.AssignedStaffId != staff.StaffId && quotation.AssignedStaff != staff.FullName))
                return NotFound(new { success = false, message = "Không tìm thấy báo giá được phân công." });

            quotation.QuotedTotalAmount = request.QuotedTotalAmount;
            quotation.AdminReplyNote = request.AdminReplyNote;
            quotation.InternalNotes = request.InternalNotes ?? quotation.InternalNotes;
            quotation.QuotedAt = DateTime.UtcNow;
            if (!string.IsNullOrWhiteSpace(request.Status) && QuotationStatusRequest.IsValid(request.Status))
                await UpdateQuotationStatus(quotation, request.Status, request.AdminReplyNote, staff.FullName);
            else
                quotation.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            await AddNotification("customer", quotation.CustomerId?.ToString(), quotation.PhoneNumber, quotation.Email,
                "Đã có phản hồi báo giá", $"Nhân viên {staff.FullName} đã phản hồi yêu cầu {quotation.RequestCode}.",
                "quotation_replied", quotation.QuotationId.ToString(), quotation.RequestCode);
            return Ok(new { success = true, message = "Đã gửi phản hồi báo giá.", data = new { id = quotation.QuotationId.ToString(), quotation.RequestCode, quotation.Status, quotation.QuotedTotalAmount, quotation.AdminReplyNote } });
        }

        [Authorize(Roles = "STAFF")]
        [HttpPost("~/api/staff-portal/notifications/{id:int}/read")]
        public async Task<IActionResult> MarkStaffNotificationRead(int id)
        {
            var staff = await GetCurrentStaff();
            var notification = await _db.PortalNotifications.FindAsync(id);
            if (staff == null) return Unauthorized(new { success = false, message = "Tài khoản nhân viên không còn hoạt động." });
            if (notification == null || notification.RecipientType != "staff" ||
                (notification.RecipientId != staff.StaffId.ToString() && notification.RecipientPhone != staff.PhoneNumber))
                return NotFound(new { success = false, message = "Không tìm thấy thông báo." });
            notification.IsRead = true;
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        [Authorize(Roles = "STAFF")]
        [HttpPost("~/api/staff-portal/notifications/read-all")]
        public async Task<IActionResult> MarkAllStaffNotificationsRead()
        {
            var staff = await GetCurrentStaff();
            if (staff == null) return Unauthorized(new { success = false, message = "Tài khoản nhân viên không còn hoạt động." });
            var notifications = await _db.PortalNotifications
                .Where(item => item.RecipientType == "staff" && (item.RecipientId == staff.StaffId.ToString() || item.RecipientPhone == staff.PhoneNumber) && !item.IsRead)
                .ToListAsync();
            notifications.ForEach(item => item.IsRead = true);
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        private async Task<SalesStaffAccount?> GetCurrentStaff()
        {
            return int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
                ? await _db.SalesStaffAccounts.SingleOrDefaultAsync(staff => staff.StaffId == id && staff.IsActive)
                : null;
        }

        private async Task UpdateQuotationStatus(Quotation quotation, string status, string? note, string changedBy)
        {
            quotation.Status = status;
            quotation.UpdatedAt = DateTime.UtcNow;
            _db.QuotationStatusHistories.Add(new QuotationStatusHistory
            {
                QuotationId = quotation.QuotationId,
                Status = status,
                Note = note,
                ChangedBy = changedBy,
                ChangedAt = quotation.UpdatedAt
            });
            await _db.SaveChangesAsync();
        }

        private async Task AddNotification(string recipientType, string? recipientId, string? phone, string? email, string title, string message, string type, string relatedId, string relatedCode)
        {
            _db.PortalNotifications.Add(new PortalNotification
            {
                RecipientType = recipientType,
                RecipientId = recipientId,
                RecipientPhone = phone,
                RecipientEmail = email,
                Title = title,
                Message = message,
                Type = type,
                RelatedId = relatedId,
                RelatedCode = relatedCode,
                ChannelStatusJson = JsonSerializer.Serialize(new { inApp = true, email = "logged", phoneDispatch = "logged" })
            });
            await _db.SaveChangesAsync();
        }

        internal static object ToNotificationResponse(PortalNotification notification)
        {
            object? channelStatus = null;
            try { channelStatus = JsonSerializer.Deserialize<object>(notification.ChannelStatusJson); }
            catch (JsonException) { channelStatus = new { inApp = true, email = "skipped", phoneDispatch = "logged" }; }
            return new
            {
                id = notification.NotificationId.ToString(),
                notification.RecipientType,
                notification.RecipientId,
                notification.RecipientPhone,
                notification.RecipientEmail,
                notification.Title,
                notification.Message,
                notification.Type,
                notification.RelatedId,
                notification.RelatedCode,
                notification.IsRead,
                channelStatus,
                notification.CreatedAt
            };
        }

        public class StaffUpsertRequest
        {
            public string? FullName { get; set; }
            public string? RoleTitle { get; set; }
            public string? PhoneNumber { get; set; }
            public string? ZaloUrl { get; set; }
            public string? Email { get; set; }
            public string? Region { get; set; }
            public bool IsActive { get; set; } = true;
            public bool IsDefault { get; set; }
            public string? Password { get; set; }
        }

        public class ResetPasswordRequest
        {
            public string NewPassword { get; set; } = string.Empty;
        }

        public class QuotationStatusRequest
        {
            public string Status { get; set; } = string.Empty;
            public string? Note { get; set; }

            public static bool IsValid(string status) => new[]
            {
                "moi_tiep_nhan", "dang_xu_ly", "da_lien_he", "da_gui_bao_gia", "da_hoan_thanh", "da_huy"
            }.Contains(status, StringComparer.Ordinal);
        }

        public class QuotationReplyRequest
        {
            public decimal? QuotedTotalAmount { get; set; }
            public string AdminReplyNote { get; set; } = string.Empty;
            public string? InternalNotes { get; set; }
            public string? Status { get; set; }
        }
    }
}
