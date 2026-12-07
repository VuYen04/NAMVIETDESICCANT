using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/company")]
    public class CompanyController : ControllerBase
    {
        private readonly NamVietDbContext _db;
        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

        public CompanyController(NamVietDbContext db)
        {
            _db = db;
        }

        [AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> Get()
        {
            var profile = await _db.CompanyProfiles.AsNoTracking().OrderBy(item => item.CompanyProfileId).FirstOrDefaultAsync();
            if (profile != null)
            {
                try
                {
                    return Ok(new { success = true, data = JsonSerializer.Deserialize<JsonElement>(profile.ProfileJson, JsonOptions) });
                }
                catch (JsonException)
                {
                    return StatusCode(500, new { success = false, message = "Dữ liệu thông tin công ty không hợp lệ." });
                }
            }

            return Ok(new
            {
                success = true,
                data = new
                {
                    companyName = "CÔNG TY TNHH VẬN TẢI & THƯƠNG MẠI NAM VIỆT",
                    brandName = "NAM VIỆT",
                    logoUrl = "/assets/aistudio/Logo_7b0835a1.png",
                    taxCode = "",
                    headquarters = "",
                    factoryAddress = "",
                    hotline = "",
                    businessPhone = "",
                    salesEmail = "",
                    technicalEmail = "",
                    businessHours = "",
                    website = "",
                    zaloPhone = "",
                    zaloUrl = "",
                    messengerUrl = "",
                    facebookUrl = "",
                    googleMapsEmbed = "",
                    introTitle = "Giải Pháp Hút Ẩm Và Bảo Quản Hàng Hóa",
                    introText = "",
                    vision = "",
                    mission = "",
                    coreValues = Array.Empty<object>(),
                    qualityCommitment = Array.Empty<string>(),
                    factoryCapacity = "",
                    experienceYearsNote = "",
                    advantages = Array.Empty<object>()
                }
            });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPut]
        public async Task<IActionResult> Update([FromBody] JsonElement profileData)
        {
            if (profileData.ValueKind != JsonValueKind.Object)
                return BadRequest(new { success = false, message = "Thông tin công ty phải là một đối tượng JSON." });

            var profile = await _db.CompanyProfiles.OrderBy(item => item.CompanyProfileId).FirstOrDefaultAsync();
            if (profile == null)
            {
                profile = new CompanyProfileRecord();
                _db.CompanyProfiles.Add(profile);
            }
            profile.ProfileJson = JsonSerializer.Serialize(profileData, JsonOptions);
            profile.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return Ok(new { success = true, data = profileData });
        }
    }
}
