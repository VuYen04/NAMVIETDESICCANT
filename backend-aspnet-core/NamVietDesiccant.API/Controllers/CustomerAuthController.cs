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
    [Route("api/customer-auth")]
    public class CustomerAuthController : ControllerBase
    {
        private readonly NamVietDbContext _db;
        private readonly PasswordService _passwords;
        private readonly JwtTokenService _tokens;

        public CustomerAuthController(
            NamVietDbContext db,
            PasswordService passwords,
            JwtTokenService tokens)
        {
            _db = db;
            _passwords = passwords;
            _tokens = tokens;
        }

        [AllowAnonymous]
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] CustomerRegistrationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.FullName) ||
                string.IsNullOrWhiteSpace(request.PhoneNumber) ||
                string.IsNullOrWhiteSpace(request.Email) ||
                string.IsNullOrWhiteSpace(request.Password) ||
                request.Password.Length < 6)
            {
                return BadRequest(new { success = false, message = "Vui lòng nhập đầy đủ thông tin và mật khẩu tối thiểu 6 ký tự." });
            }

            var email = request.Email.Trim().ToLowerInvariant();
            var phone = request.PhoneNumber.Trim();
            if (await _db.CustomerAccounts.AnyAsync(c => c.Email == email || c.PhoneNumber == phone))
            {
                return Conflict(new { success = false, message = "Email hoặc số điện thoại đã được đăng ký." });
            }

            var (hash, salt) = _passwords.HashPassword(request.Password);
            var customer = new CustomerAccount
            {
                FullName = request.FullName.Trim(),
                PhoneNumber = phone,
                Email = email,
                CompanyName = request.CompanyName?.Trim(),
                TaxCode = request.TaxCode?.Trim(),
                Address = request.Address?.Trim(),
                PasswordHash = hash,
                Salt = salt
            };

            _db.CustomerAccounts.Add(customer);
            await _db.SaveChangesAsync();

            return Ok(CreateAuthResponse(customer));
        }

        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] CustomerLoginRequest request)
        {
            var identifier = request.Identifier.Trim();
            var customer = await _db.CustomerAccounts
                .SingleOrDefaultAsync(c =>
                    c.IsActive &&
                    (c.Email == identifier.ToLower() || c.PhoneNumber == identifier));

            if (customer == null || !_passwords.VerifyPassword(request.Password, customer.PasswordHash, customer.Salt))
            {
                return Unauthorized(new { success = false, message = "Email/số điện thoại hoặc mật khẩu không chính xác." });
            }

            customer.LastLoginAt = DateTime.UtcNow;
            customer.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(CreateAuthResponse(customer));
        }

        [Authorize(Roles = "CUSTOMER")]
        [HttpGet("me")]
        public async Task<IActionResult> Me()
        {
            var customer = await GetCurrentCustomer();
            return customer == null
                ? Unauthorized(new { success = false, message = "Tài khoản khách hàng không còn hoạt động." })
                : Ok(new { success = true, user = ToPublicUser(customer) });
        }

        [Authorize(Roles = "CUSTOMER")]
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile([FromBody] CustomerProfileRequest request)
        {
            var customer = await GetCurrentCustomer();
            if (customer == null)
            {
                return Unauthorized(new { success = false, message = "Tài khoản khách hàng không còn hoạt động." });
            }

            if (request.Email != null)
            {
                var email = request.Email.Trim().ToLowerInvariant();
                if (await _db.CustomerAccounts.AnyAsync(c => c.Email == email && c.CustomerId != customer.CustomerId))
                {
                    return Conflict(new { success = false, message = "Email đã được sử dụng." });
                }
                customer.Email = email;
            }

            if (request.FullName != null) customer.FullName = request.FullName.Trim();
            if (request.PhoneNumber != null) customer.PhoneNumber = request.PhoneNumber.Trim();
            if (request.CompanyName != null) customer.CompanyName = request.CompanyName.Trim();
            if (request.TaxCode != null) customer.TaxCode = request.TaxCode.Trim();
            if (request.Address != null) customer.Address = request.Address.Trim();
            customer.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(new { success = true, user = ToPublicUser(customer) });
        }

        [HttpPost("logout")]
        public IActionResult Logout()
        {
            return Ok(new { success = true, message = "Đăng xuất thành công." });
        }

        private async Task<CustomerAccount?> GetCurrentCustomer()
        {
            return int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
                ? await _db.CustomerAccounts.SingleOrDefaultAsync(c => c.CustomerId == id && c.IsActive)
                : null;
        }

        private object CreateAuthResponse(CustomerAccount customer)
        {
            var (token, expiresAt) = _tokens.CreateToken(
                customer.CustomerId,
                customer.Email,
                customer.FullName,
                "CUSTOMER");
            return new { success = true, token, expiresAt, user = ToPublicUser(customer) };
        }

        private static object ToPublicUser(CustomerAccount customer) => new
        {
            id = customer.CustomerId.ToString(),
            customer.FullName,
            customer.PhoneNumber,
            customer.Email,
            customer.CompanyName,
            customer.TaxCode,
            customer.Address,
            lastLogin = customer.LastLoginAt,
            createdAt = customer.CreatedAt
        };

        public class CustomerRegistrationRequest
        {
            public string FullName { get; set; } = string.Empty;
            public string PhoneNumber { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
            public string? CompanyName { get; set; }
            public string? TaxCode { get; set; }
            public string? Address { get; set; }
        }

        public class CustomerLoginRequest
        {
            public string Identifier { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class CustomerProfileRequest
        {
            public string? FullName { get; set; }
            public string? PhoneNumber { get; set; }
            public string? Email { get; set; }
            public string? CompanyName { get; set; }
            public string? TaxCode { get; set; }
            public string? Address { get; set; }
        }
    }
}
