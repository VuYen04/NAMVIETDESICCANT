using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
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

            // Lưu vào database
            _context.Quotations.Add(quotation);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = quotation.QuotationId },
                new
                {
                    success = true,
                    message = "Gửi yêu cầu báo giá thành công.",
                    data = new
                    {
                        quotation.QuotationId,
                        quotation.RequestCode,
                        quotation.Status,
                        quotation.CreatedAt
                    }
                });
        }

        // GET: api/quotations
        // Lấy danh sách yêu cầu báo giá
        [Authorize(Roles = "ADMIN")]
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var quotations = await _context.Quotations
                .AsNoTracking()
                .OrderByDescending(q => q.CreatedAt)
                .Select(q => new
                {
                    q.QuotationId,
                    q.RequestCode,
                    q.CustomerName,
                    q.CompanyName,
                    q.PhoneNumber,
                    q.Email,
                    q.Status,
                    q.CreatedAt,
                    ItemCount = q.Items.Count
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                total = quotations.Count,
                data = quotations
            });
        }

        // GET: api/quotations/{id}
        // Xem chi tiết yêu cầu báo giá
        [Authorize(Roles = "ADMIN")]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var quotation = await _context.Quotations
                .AsNoTracking()
                .Where(q => q.QuotationId == id)
                .Select(q => new
                {
                    q.QuotationId,
                    q.RequestCode,
                    q.CustomerName,
                    q.CompanyName,
                    q.PhoneNumber,
                    q.Email,
                    q.Address,
                    q.IntendedUse,
                    q.TechnicalRequirements,
                    q.AdditionalNotes,
                    q.Status,
                    q.InternalNotes,
                    q.QuotedTotalAmount,
                    q.AssignedStaff,
                    q.CreatedAt,
                    q.UpdatedAt,

                    Items = q.Items.Select(item => new
                    {
                        item.QuotationItemId,
                        item.ProductId,
                        item.ProductCode,
                        item.ProductName,
                        item.PackagingType,
                        item.Quantity,
                        item.Unit,
                        item.ItemNote
                    }).ToList()
                })
                .FirstOrDefaultAsync();

            if (quotation == null)
            {
                return NotFound(new
                {
                    success = false,
                    message = "Không tìm thấy yêu cầu báo giá."
                });
            }

            return Ok(new
            {
                success = true,
                data = quotation
            });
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

    var allowedStatuses = new[]
    {
        "moi_tiep_nhan",
        "dang_xu_ly",
        "da_bao_gia",
        "hoan_tat",
        "tu_choi"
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
}

