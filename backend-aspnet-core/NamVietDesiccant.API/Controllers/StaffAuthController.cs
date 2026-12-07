using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using NamVietDesiccant.API.Services;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/staff-auth")]
    public class StaffAuthController : ControllerBase
    {
        private readonly NamVietDbContext _db;
        private readonly PasswordService _passwords;
        private readonly JwtTokenService _tokens;

        public StaffAuthController(NamVietDbContext db, PasswordService passwords, JwtTokenService tokens)
        {
            _db = db;
            _passwords = passwords;
            _tokens = tokens;
        }

        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] StaffLoginRequest request)
        {
            var identifier = request.Identifier.Trim();
            var staff = await _db.SalesStaffAccounts.SingleOrDefaultAsync(s =>
                s.IsActive &&
                ((s.Email != null && s.Email == identifier.ToLower()) || s.PhoneNumber == identifier));

            if (staff == null || !_passwords.VerifyPassword(request.Password, staff.PasswordHash, staff.Salt))
            {
                return Unauthorized(new { success = false, message = "Số điện thoại/email hoặc mật khẩu không chính xác." });
            }

            var (token, expiresAt) = _tokens.CreateToken(staff.StaffId, staff.Email ?? staff.PhoneNumber, staff.FullName, "STAFF");
            return Ok(new { success = true, token, expiresAt, staff = ToPublicStaff(staff) });
        }

        [Authorize(Roles = "STAFF")]
        [HttpGet("me")]
        public async Task<IActionResult> Me()
        {
            var staff = await GetCurrentStaff();
            return staff == null
                ? Unauthorized(new { success = false, message = "Tài khoản nhân viên không còn hoạt động." })
                : Ok(new { success = true, staff = ToPublicStaff(staff) });
        }

        [HttpPost("logout")]
        public IActionResult Logout()
        {
            return Ok(new { success = true, message = "Đăng xuất thành công." });
        }

        [Authorize(Roles = "STAFF")]
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            var staff = await GetCurrentStaff();
            if (staff == null || !_passwords.VerifyPassword(request.OldPassword, staff.PasswordHash, staff.Salt))
            {
                return BadRequest(new { success = false, message = "Mật khẩu hiện tại không chính xác." });
            }

            if (string.IsNullOrWhiteSpace(request.NewPassword) || request.NewPassword.Length < 8)
            {
                return BadRequest(new { success = false, message = "Mật khẩu mới phải có ít nhất 8 ký tự." });
            }

            var (hash, salt) = _passwords.HashPassword(request.NewPassword);
            staff.PasswordHash = hash;
            staff.Salt = salt;
            staff.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Đổi mật khẩu thành công." });
        }

        private Task<SalesStaffAccount?> GetCurrentStaff()
        {
            return int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
                ? _db.SalesStaffAccounts.SingleOrDefaultAsync(s => s.StaffId == id && s.IsActive)
                : Task.FromResult<SalesStaffAccount?>(null);
        }

        internal static object ToPublicStaff(SalesStaffAccount staff) => new
        {
            id = staff.StaffId.ToString(),
            staff.FullName,
            staff.RoleTitle,
            staff.PhoneNumber,
            staff.ZaloUrl,
            staff.Email,
            staff.Region,
            staff.IsActive,
            staff.IsDefault
        };

        public class StaffLoginRequest
        {
            public string Identifier { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class ChangePasswordRequest
        {
            public string OldPassword { get; set; } = string.Empty;
            public string NewPassword { get; set; } = string.Empty;
        }
    }
}
