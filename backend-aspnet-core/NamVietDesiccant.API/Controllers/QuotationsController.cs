using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using NamVietDesiccant.API.Services;
using System.ComponentModel.DataAnnotations;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class QuotationsController : ControllerBase
    {
        private readonly NamVietDbContext _context;

        public QuotationsController(NamVietDbContext context)
        {
            _context = context;
        }

        // POST: api/quotations
        // Khách hàng gửi yêu cầu báo giá
        [AllowAnonymous]
	[EnableRateLimiting("ContactMessages")]
	[HttpPost]
	public async Task<IActionResult> Create(
    [FromBody] CreateQuotationRequest request)
        {
            // Kiểm tra thông tin khách hàng
            if (string.IsNullOrWhiteSpace(request.CustomerName) ||
                string.IsNullOrWhiteSpace(request.CompanyName) ||
                string.IsNullOrWhiteSpace(request.PhoneNumber) ||
                string.IsNullOrWhiteSpace(request.Email) ||
                string.IsNullOrWhiteSpace(request.Address))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Vui lòng nhập đầy đủ thông tin khách hàng."
                });
            }

            // Kiểm tra danh sách sản phẩm
            if (request.Items == null || request.Items.Count == 0)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Vui lòng chọn ít nhất một sản phẩm."
                });
            }

            // Kiểm tra phần tử sản phẩm không được null
            if (request.Items.Any(item => item == null))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Thông tin sản phẩm không hợp lệ."
                });
            }

            // Lấy danh sách ProductId
            var productIds = request.Items
                .Where(item => item.ProductId.HasValue)
                .Select(item => item.ProductId!.Value)
                .Distinct()
                .ToList();

            // Chỉ lấy sản phẩm đang hoạt động
            var products = await _context.Products
                .Where(product =>
                    productIds.Contains(product.ProductId) &&
                    product.IsActive)
                .ToDictionaryAsync(product => product.ProductId);

            // Kiểm tra từng sản phẩm
            foreach (var item in request.Items)
            {
                if (item.Quantity <= 0)
                {
                    return BadRequest(new
                    {
                        success = false,
                        message = "Số lượng sản phẩm phải lớn hơn 0."
                    });
                }

                if (!item.ProductId.HasValue ||
                    !products.ContainsKey(item.ProductId.Value))
                {
                    return BadRequest(new
                    {
                        success = false,
                        message = $"Sản phẩm không hợp lệ: {item.ProductId}"
                    });
                }
            }

            var now = DateTime.UtcNow;

            // Tạo yêu cầu báo giá
            var quotation = new Quotation
            {
                RequestCode = GenerateRequestCode(),

                CustomerName = request.CustomerName.Trim(),
                CompanyName = request.CompanyName.Trim(),
                PhoneNumber = request.PhoneNumber.Trim(),
                Email = request.Email.Trim(),
                Address = request.Address.Trim(),

                IntendedUse = string.IsNullOrWhiteSpace(request.IntendedUse)
                    ? null
                    : request.IntendedUse.Trim(),

                TechnicalRequirements = string.IsNullOrWhiteSpace(request.TechnicalRequirements)
                    ? null
                    : request.TechnicalRequirements.Trim(),

                AdditionalNotes = string.IsNullOrWhiteSpace(request.AdditionalNotes)
                    ? null
                    : request.AdditionalNotes.Trim(),

                CustomerId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId) &&
                    User.IsInRole("CUSTOMER") ? customerId : null,
                AssignedStaffId = request.AssignedStaffId,
                IsUrgent = request.IsUrgent,
                Status = "moi_tiep_nhan",
                CreatedAt = now,
                UpdatedAt = now
            };

            // Thêm sản phẩm vào yêu cầu báo giá
            foreach (var item in request.Items)
            {
                var product = products[item.ProductId!.Value];

                quotation.Items.Add(new QuotationItem
                {
                    ProductId = product.ProductId,
                    ProductCode = product.ProductCode,
                    ProductName = product.Name,

                    PackagingType = string.IsNullOrWhiteSpace(item.PackagingType)
                        ? null
                        : item.PackagingType.Trim(),

                    Quantity = item.Quantity,

                    Unit = string.IsNullOrWhiteSpace(item.Unit)
                        ? product.PriceUnit
                        : item.Unit.Trim(),

                    ItemNote = string.IsNullOrWhiteSpace(item.ItemNote)
                        ? null
                        : item.ItemNote.Trim()
                });
            }

            if (request.AssignedStaffId.HasValue)
            {
                var assignedStaff = await _context.SalesStaffAccounts
                    .AsNoTracking()
                    .FirstOrDefaultAsync(staff => staff.StaffId == request.AssignedStaffId.Value && staff.IsActive);
                if (assignedStaff != null) quotation.AssignedStaff = assignedStaff.FullName;
            }

            // Lưu vào database
            _context.Quotations.Add(quotation);
            await _context.SaveChangesAsync();
            await _context.Entry(quotation).Collection(item => item.StatusHistories).LoadAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = quotation.QuotationId },
                new
                {
                    success = true,
                    message = "Gửi yêu cầu báo giá thành công.",
                    data = QuotationResponseMapper.ToResponse(quotation)
                });
        }

        [Authorize(Roles = "CUSTOMER")]
        [HttpGet("my")]
        public async Task<IActionResult> GetMine()
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId))
                return Unauthorized(new { success = false, message = "Phiên đăng nhập khách hàng không hợp lệ." });

            var quotations = await _context.Quotations
                .AsNoTracking()
                .Include(item => item.Items)
                .Include(item => item.StatusHistories)
                .Where(item => item.CustomerId == customerId)
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();
            return Ok(new { success = true, data = quotations.Select(QuotationResponseMapper.ToResponse) });
        }

        [AllowAnonymous]
        [HttpGet("lookup")]
        public async Task<IActionResult> Lookup([FromQuery] string code, [FromQuery] string phone)
        {
            if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(phone))
                return BadRequest(new { success = false, message = "Vui lòng cung cấp Mã báo giá và Số điện thoại để tra cứu." });

            var quotations = await _context.Quotations
                .AsNoTracking()
                .Include(item => item.Items)
                .Include(item => item.StatusHistories)
                .Where(item => item.RequestCode == code.Trim() && item.PhoneNumber == phone.Trim())
                .ToListAsync();
            return Ok(new { success = true, data = quotations.Select(QuotationResponseMapper.ToResponse) });
        }

        // GET: api/quotations
        // Lấy danh sách yêu cầu báo giá
        [Authorize(Roles = "ADMIN")]
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? status,
            [FromQuery] string? search,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate,
            [FromQuery] bool urgentOnly = false,
            [FromQuery] int? staffId = null)
        {
            var query = _context.Quotations.AsNoTracking().AsQueryable();
            if (!string.IsNullOrWhiteSpace(status)) query = query.Where(item => item.Status == status);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query = query.Where(item =>
                    item.RequestCode.Contains(term) ||
                    item.CustomerName.Contains(term) ||
                    item.CompanyName.Contains(term) ||
                    item.PhoneNumber.Contains(term));
            }
            if (startDate.HasValue) query = query.Where(item => item.CreatedAt >= startDate.Value);
            if (endDate.HasValue) query = query.Where(item => item.CreatedAt < endDate.Value.Date.AddDays(1));
            if (urgentOnly) query = query.Where(item => item.IsUrgent);
            if (staffId.HasValue) query = query.Where(item => item.AssignedStaffId == staffId.Value);

            var quotations = await query
                .Include(item => item.Items)
                .Include(item => item.StatusHistories)
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();

            return Ok(new
            {
                success = true,
                total = quotations.Count,
                data = quotations.Select(QuotationResponseMapper.ToResponse)
            });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpGet("export/excel")]
        public async Task<IActionResult> ExportExcel()
        {
            var quotations = await _context.Quotations
                .AsNoTracking()
                .Include(item => item.Items)
                .OrderByDescending(item => item.CreatedAt)
                .ToListAsync();

            var rows = new List<string>
            {
                "Ma bao gia,Khach hang,Cong ty,So dien thoai,Email,Trang thai,San pham,So luong,Don vi,Ngay tao"
            };
            foreach (var quotation in quotations)
            {
                var items = quotation.Items.Count == 0 ? new QuotationItem[] { new() } : quotation.Items;
                foreach (var item in items)
                {
                    rows.Add(string.Join(",", new[]
                    {
                        quotation.RequestCode, quotation.CustomerName, quotation.CompanyName,
                        quotation.PhoneNumber, quotation.Email, quotation.Status, item.ProductName,
                        item.Quantity.ToString(), item.Unit, quotation.CreatedAt.ToString("O")
                    }.Select(CsvEscape)));
                }
            }

            var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(string.Join("\r\n", rows))).ToArray();
            return File(bytes, "text/csv; charset=utf-8", $"NamViet_BaoGia_{DateTime.UtcNow:yyyyMMddHHmmss}.csv");
        }

        // GET: api/quotations/{id}
        // Xem chi tiết yêu cầu báo giá
        [Authorize]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var quotation = await _context.Quotations
                .AsNoTracking()
                .Include(q => q.Items)
                .Include(q => q.StatusHistories)
                .Where(q => q.QuotationId == id)
                .FirstOrDefaultAsync();

            if (quotation == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy yêu cầu báo giá."
                });
            }

            if (User.IsInRole("CUSTOMER"))
            {
                var ownsQuote = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId)
                    && (quotation.CustomerId == customerId ||
                        await _context.CustomerAccounts.AnyAsync(customer =>
                            customer.CustomerId == customerId && customer.PhoneNumber == quotation.PhoneNumber));
                if (!ownsQuote) return Forbid();
            }

            return Ok(new { success = true, data = QuotationResponseMapper.ToResponse(quotation) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateDetails(int id, [FromBody] UpdateQuotationDetailsRequest request)
        {
            var quotation = await _context.Quotations.FindAsync(id);
            if (quotation == null) return NotFound(new { success = false, message = "Không tìm thấy báo giá." });
            if (request.QuotedTotalAmount < 0)
                return BadRequest(new { success = false, message = "Giá trị báo giá không được âm." });

            if (request.InternalNotes != null) quotation.InternalNotes = request.InternalNotes;
            if (request.AdminReplyNote != null) quotation.AdminReplyNote = request.AdminReplyNote;
            if (request.QuotedTotalAmount.HasValue) quotation.QuotedTotalAmount = request.QuotedTotalAmount;
            if (request.AssignedStaffId.HasValue)
            {
                var staff = await _context.SalesStaffAccounts.FindAsync(request.AssignedStaffId.Value);
                if (staff == null) return BadRequest(new { success = false, message = "Nhân viên được phân công không tồn tại." });
                quotation.AssignedStaffId = staff.StaffId;
                quotation.AssignedStaff = staff.FullName;
            }
            if (request.AssignedStaff != null) quotation.AssignedStaff = request.AssignedStaff;
            quotation.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            await _context.Entry(quotation).Collection(item => item.Items).LoadAsync();
            await _context.Entry(quotation).Collection(item => item.StatusHistories).LoadAsync();
            return Ok(new { success = true, data = QuotationResponseMapper.ToResponse(quotation), message = "Cập nhật thông tin báo giá thành công." });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPost("{id:int}/reply")]
        public async Task<IActionResult> Reply(int id, [FromBody] UpdateQuotationDetailsRequest request)
        {
            var quotation = await _context.Quotations.FindAsync(id);
            if (quotation == null) return NotFound(new { success = false, message = "Không tìm thấy yêu cầu báo giá." });
            if (request.QuotedTotalAmount < 0)
                return BadRequest(new { success = false, message = "Giá trị báo giá phải là số hợp lệ." });
            if (!string.IsNullOrWhiteSpace(request.Status) && !IsValidStatus(request.Status))
                return BadRequest(new { success = false, message = "Trạng thái báo giá không hợp lệ." });

            quotation.QuotedTotalAmount = request.QuotedTotalAmount ?? quotation.QuotedTotalAmount;
            quotation.AdminReplyNote = request.AdminReplyNote ?? quotation.AdminReplyNote;
            quotation.InternalNotes = request.InternalNotes ?? quotation.InternalNotes;
            quotation.QuotedAt = DateTime.UtcNow;
            var status = request.Status ?? "da_gui_bao_gia";
            if (quotation.Status != status)
            {
                quotation.Status = status;
                _context.QuotationStatusHistories.Add(new QuotationStatusHistory
                {
                    QuotationId = quotation.QuotationId,
                    Status = status,
                    ChangedBy = User.FindFirstValue(ClaimTypes.Name),
                    Note = quotation.AdminReplyNote,
                    ChangedAt = DateTime.UtcNow
                });
            }
            quotation.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            await _context.Entry(quotation).Collection(item => item.Items).LoadAsync();
            await _context.Entry(quotation).Collection(item => item.StatusHistories).LoadAsync();
            return Ok(new
            {
                success = true,
                message = "Đã lưu phản hồi báo giá và thông báo trực tuyến tới khách hàng.",
                data = QuotationResponseMapper.ToResponse(quotation),
                emailNote = "Chưa cấu hình gửi email."
            });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var quotation = await _context.Quotations.FindAsync(id);
            if (quotation == null) return NotFound(new { success = false, message = "Không tìm thấy báo giá." });
            _context.Quotations.Remove(quotation);
            await _context.SaveChangesAsync();
            return Ok(new { success = true, message = "Đã xóa yêu cầu báo giá." });
        }

// GET: api/quotations/{id}/history
// Xem lịch sử thay đổi trạng thái báo giá
[Authorize(Roles = "ADMIN")]
[HttpGet("{id:int}/history")]
public async Task<IActionResult> GetHistory(int id)
{
    // Kiểm tra yêu cầu báo giá có tồn tại không
    var quotationExists = await _context.Quotations
        .AnyAsync(q => q.QuotationId == id);

    if (!quotationExists)
    {
        return NotFound(new
        {
            success = false,
            message = "Không tìm thấy yêu cầu báo giá."
        });
    }

    // Lấy lịch sử thay đổi trạng thái
    var histories = await _context.QuotationStatusHistories
        .AsNoTracking()
        .Where(h => h.QuotationId == id)
        .OrderByDescending(h => h.ChangedAt)
        .ThenByDescending(h => h.HistoryId)
        .Select(h => new
        {
            h.HistoryId,
            h.QuotationId,
            h.Status,
            h.ChangedBy,
            h.Note,
            h.ChangedAt
        })
        .ToListAsync();

    return Ok(new
    {
        success = true,
        quotationId = id,
        total = histories.Count,
        data = histories
    });
}

        // PUT: api/quotations/{id}/status
// Cập nhật trạng thái và ghi lịch sử báo giá
[Authorize(Roles = "ADMIN")]
[HttpPut("{id:int}/status")]

public async Task<IActionResult> UpdateStatus(
    int id,
    [FromBody] UpdateQuotationStatusRequest request)
{
    var quotation = await _context.Quotations
        .FirstOrDefaultAsync(q => q.QuotationId == id);

    if (quotation == null)
    {
        return NotFound(new
        {
            success = false,
            message = "Không tìm thấy yêu cầu báo giá."
        });
    }

    var newStatus = request.Status?.Trim();

    if (string.IsNullOrWhiteSpace(newStatus) || !IsValidStatus(newStatus))
    {
        return BadRequest(new
        {
            success = false,
            message = "Trạng thái không hợp lệ.",
            allowedStatuses = new[] { "moi_tiep_nhan", "dang_xu_ly", "da_lien_he", "da_gui_bao_gia", "da_hoan_thanh", "da_huy" }
        });
    }

    // Nếu trạng thái không thay đổi, không tạo lịch sử mới
    if (string.Equals(
        quotation.Status,
        newStatus,
        StringComparison.Ordinal))
    {
        return Ok(new
        {
            success = true,
            message = "Trạng thái không thay đổi. Không tạo lịch sử mới.",
            data = new
            {
                quotation.QuotationId,
                quotation.RequestCode,
                quotation.Status,
                quotation.UpdatedAt
            },
            history = (object?)null
        });
    }

    var now = DateTime.UtcNow;

    var changedBy =
        User.FindFirstValue(ClaimTypes.Name)
        ?? User.FindFirstValue(ClaimTypes.Email);

    var note = string.IsNullOrWhiteSpace(request.Note)
        ? null
        : request.Note.Trim();

    await using var transaction =
        await _context.Database.BeginTransactionAsync();

    try
    {
        // Cập nhật trạng thái báo giá
        quotation.Status = newStatus;
        quotation.UpdatedAt = now;

        // Tạo lịch sử thay đổi trạng thái
        var history = new QuotationStatusHistory
        {
            QuotationId = quotation.QuotationId,
            Status = newStatus,
            ChangedBy = changedBy,
            Note = note,
            ChangedAt = now
        };

        _context.QuotationStatusHistories.Add(history);

        // Lưu trạng thái và lịch sử trong cùng transaction
        await _context.SaveChangesAsync();

        await transaction.CommitAsync();

        return Ok(new
        {
            success = true,
            message = "Cập nhật trạng thái và lưu lịch sử thành công.",
            data = new
            {
                quotation.QuotationId,
                quotation.RequestCode,
                quotation.Status,
                quotation.UpdatedAt
            },
            history = new
            {
                history.HistoryId,
                history.Status,
                history.ChangedBy,
                history.Note,
                history.ChangedAt
            }
        });
    }
    catch
    {
        await transaction.RollbackAsync();
        throw;
    }
}

        private static bool IsValidStatus(string status) => new[]
        {
            "moi_tiep_nhan", "dang_xu_ly", "da_lien_he", "da_gui_bao_gia", "da_hoan_thanh", "da_huy"
        }.Contains(status, StringComparer.Ordinal);

        private static string CsvEscape(string value) => $"\"{value.Replace("\"", "\"\"")}\"";

        // Sinh mã yêu cầu báo giá
        private string GenerateRequestCode()
        {
            var date = DateTime.UtcNow.ToString("yyyyMMdd");

            var uniqueCode = Guid.NewGuid()
                .ToString("N")[..12]
                .ToUpperInvariant();

            return $"NVBG-{date}-{uniqueCode}";
        }
    }

    // DTO: Dữ liệu khách hàng gửi yêu cầu báo giá
    public class CreateQuotationRequest
    {
        [Required, StringLength(150)]
        public string CustomerName { get; set; } = string.Empty;

        [Required, StringLength(200)]
        public string CompanyName { get; set; } = string.Empty;

        [Required, StringLength(20)]
        public string PhoneNumber { get; set; } = string.Empty;

        [Required, EmailAddress, StringLength(150)]
        public string Email { get; set; } = string.Empty;

        [Required, StringLength(300)]
        public string Address { get; set; } = string.Empty;

        [StringLength(500)]
        public string? IntendedUse { get; set; }

        [StringLength(4000)]
        public string? TechnicalRequirements { get; set; }

        [StringLength(4000)]
        public string? AdditionalNotes { get; set; }

        public bool IsUrgent { get; set; }
        public int? AssignedStaffId { get; set; }

        [Required, MinLength(1)]
        public List<CreateQuotationItemRequest> Items { get; set; } = new();
    }

    // DTO: Sản phẩm trong yêu cầu báo giá
    public class CreateQuotationItemRequest
    {
        [Required]
        public int? ProductId { get; set; }

        [StringLength(150)]
        public string? PackagingType { get; set; }

        [Range(typeof(decimal), "0.01", "999999999")]
        public decimal Quantity { get; set; } = 1;

        [StringLength(50)]
        public string? Unit { get; set; } = "kg";

        [StringLength(255)]
        public string? ItemNote { get; set; }
    }

    // DTO: Cập nhật trạng thái báo giá
public class UpdateQuotationStatusRequest
{
    [Required, StringLength(50)]
    public string Status { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Note { get; set; }
}

public class UpdateQuotationDetailsRequest
{
    public string? InternalNotes { get; set; }
    public string? AdminReplyNote { get; set; }
    public decimal? QuotedTotalAmount { get; set; }
    public string? AssignedStaff { get; set; }
    public int? AssignedStaffId { get; set; }
    public string? Status { get; set; }
}
}

