
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.DTOs.Auth;
using NamVietDesiccant.API.Services;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly NamVietDbContext _db;
        private readonly PasswordService _passwordService;
        private readonly IConfiguration _configuration;

        public AuthController(
            NamVietDbContext db,
            PasswordService passwordService,
            IConfiguration configuration)
        {
            _db = db;
            _passwordService = passwordService;
            _configuration = configuration;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(
            [FromBody] LoginRequest request)
        {
            var email = request.Email.Trim().ToLowerInvariant();

            var user = await _db.AdminUsers
                .Include(u => u.Role)
                .SingleOrDefaultAsync(u => u.Email == email);

            // Không tiết lộ email có tồn tại hay không.
            if (user == null ||
                !user.IsActive ||
                user.Role == null ||
                string.IsNullOrWhiteSpace(user.Role.RoleCode))
            {
                return Unauthorized(new
                {
                    message = "Email hoặc mật khẩu không chính xác."
                });
            }

            var passwordIsValid = _passwordService.VerifyPassword(
                request.Password,
                user.PasswordHash,
                user.Salt);

            if (!passwordIsValid)
            {
                return Unauthorized(new
                {
                    message = "Email hoặc mật khẩu không chính xác."
                });
            }

            var jwtKey = _configuration["Jwt:Key"];
            var issuer = _configuration["Jwt:Issuer"];
            var audience = _configuration["Jwt:Audience"];

            if (string.IsNullOrWhiteSpace(jwtKey) ||
                string.IsNullOrWhiteSpace(issuer) ||
                string.IsNullOrWhiteSpace(audience))
            {
                return StatusCode(500, new
                {
                    message = "Cấu hình xác thực chưa đầy đủ."
                });
            }

            var expirationMinutes =
                _configuration.GetValue<int>("Jwt:ExpirationMinutes", 60);

            if (expirationMinutes <= 0)
                expirationMinutes = 60;

            var now = DateTime.UtcNow;
            var expiresAt = now.AddMinutes(expirationMinutes);

            var claims = new List<Claim>
            {
                new Claim(
                    ClaimTypes.NameIdentifier,
                    user.UserId.ToString()),

                new Claim(ClaimTypes.Email, user.Email),

                new Claim(ClaimTypes.Name, user.FullName),

                new Claim("role", user.Role.RoleCode)
            };

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey));

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                notBefore: now,
                expires: expiresAt,
                signingCredentials: credentials);

            var accessToken = new JwtSecurityTokenHandler()
                .WriteToken(token);

            user.LastLoginAt = now;
            user.UpdatedAt = now;

            await _db.SaveChangesAsync();

            var response = new LoginResponse
            {
                AccessToken = accessToken,
                TokenType = "Bearer",
                ExpiresAt = expiresAt,
                UserId = user.UserId,
                Email = user.Email,
                FullName = user.FullName,
                Role = user.Role.RoleCode
            };

            return Ok(response);
        }
    }
}
