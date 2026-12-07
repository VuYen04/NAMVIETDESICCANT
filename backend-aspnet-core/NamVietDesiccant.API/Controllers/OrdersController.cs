using System.Security.Claims;
using System.Text;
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
    [Route("api/orders")]
    public class OrdersController : ControllerBase
    {
        private readonly NamVietDbContext _db;
        private readonly IConfiguration _configuration;

        public OrdersController(NamVietDbContext db, IConfiguration configuration)
        {
            _db = db;
            _configuration = configuration;
        }

        [Authorize(Roles = "CUSTOMER")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateOrderRequest request)
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId))
                return Unauthorized(new { success = false, message = "Phiên đăng nhập khách hàng không hợp lệ." });
            if (string.IsNullOrWhiteSpace(request.CustomerName) ||
                string.IsNullOrWhiteSpace(request.PhoneNumber) ||
                string.IsNullOrWhiteSpace(request.Address))
                return BadRequest(new { success = false, message = "Vui lòng cung cấp họ tên, số điện thoại và địa chỉ nhận hàng." });
            if (request.Items.Count == 0)
                return BadRequest(new { success = false, message = "Giỏ hàng đang trống." });
            if (!new[] { "cod", "bank_transfer", "company_invoice" }.Contains(request.PaymentMethod))
                return BadRequest(new { success = false, message = "Phương thức thanh toán không hợp lệ." });

            var customer = await _db.CustomerAccounts.FindAsync(customerId);
            if (customer == null || !customer.IsActive)
                return Unauthorized(new { success = false, message = "Tài khoản khách hàng không còn hoạt động." });

            var products = new Dictionary<int, Product>();
            foreach (var item in request.Items)
            {
                if (!TryParseProductId(item.ProductId, out var productId) || item.Quantity < 1)
                    return BadRequest(new { success = false, message = "Thông tin sản phẩm hoặc số lượng đặt hàng không hợp lệ." });
                var product = await _db.Products.FirstOrDefaultAsync(p => p.ProductId == productId && p.IsActive);
                if (product == null)
                    return BadRequest(new { success = false, message = $"Sản phẩm ({item.ProductId}) không tồn tại hoặc đã ngừng kinh doanh." });
                if (product.BasePrice == null || product.BasePrice < 0)
                    return BadRequest(new { success = false, message = $"Sản phẩm {product.Name} cần liên hệ để nhận báo giá." });
                products[productId] = product;
            }

            var now = DateTime.UtcNow;
            var order = new CustomerOrderRecord
            {
                OrderCode = $"NV-DH-{now:yyyyMM}-{Guid.NewGuid():N}"[..25].ToUpperInvariant(),
                CustomerId = customerId,
                CustomerName = request.CustomerName.Trim(),
                PhoneNumber = request.PhoneNumber.Trim(),
                Email = request.Email?.Trim() ?? customer.Email,
                CompanyName = request.CompanyName?.Trim() ?? customer.CompanyName,
                TaxCode = request.TaxCode?.Trim() ?? customer.TaxCode,
                Address = request.Address.Trim(),
                Notes = request.Notes?.Trim(),
                PaymentMethod = request.PaymentMethod,
                PaymentStatus = request.PaymentMethod == "bank_transfer" ? "cho_thanh_toan" : "chua_thanh_toan",
                Status = "cho_xac_nhan",
                CreatedAt = now,
                UpdatedAt = now
            };

            foreach (var item in request.Items)
            {
                TryParseProductId(item.ProductId, out var productId);
                var product = products[productId];
                var quantity = item.Quantity;
                var price = product.BasePrice!.Value;
                var lineTotal = price * quantity;
                order.Items.Add(new CustomerOrderItemRecord
                {
                    ProductId = product.ProductId,
                    ProductCode = product.ProductCode,
                    ProductName = product.Name,
                    ImageUrl = product.ImageUrl,
                    PackagingType = item.PackagingType,
                    Price = price,
                    Quantity = quantity,
                    Unit = item.Unit ?? product.PriceUnit,
                    LineTotal = lineTotal
                });
                order.Subtotal += lineTotal;
            }

            order.ShippingFee = order.Subtotal >= 1_000_000 ? 0 : 30_000;
            order.TotalAmount = order.Subtotal + order.ShippingFee;
            if (request.PaymentMethod == "bank_transfer" && await GetBankDetails() == null)
                return StatusCode(503, new { success = false, message = "Thông tin tài khoản nhận thanh toán chưa được cấu hình." });

            _db.CustomerOrders.Add(order);
            await _db.SaveChangesAsync();
            await _db.Entry(order).Collection(item => item.Items).LoadAsync();

            await AddNotification("admin", null, null, null,
                $"Đơn hàng mới {order.OrderCode}",
                $"{order.CustomerName} ({order.PhoneNumber}) đặt mua {order.Items.Count} sản phẩm.",
                "order_new", order.OrderId.ToString(), order.OrderCode);

            var paymentQr = order.PaymentMethod == "bank_transfer" ? await BuildPaymentQr(order) : null;
            return StatusCode(201, new
            {
                success = true,
                message = order.PaymentMethod == "bank_transfer"
                    ? "Đã tạo đơn hàng. Vui lòng quét mã QR để thanh toán."
                    : "Đặt mua hàng thành công. Nam Việt sẽ sớm xác nhận đơn hàng.",
                code = order.OrderCode,
                data = ToResponse(order),
                paymentQR = paymentQr
            });
        }

        [AllowAnonymous]
        [HttpPost("~/api/payments/qr")]
        public async Task<IActionResult> GeneratePaymentQr([FromBody] PaymentQrRequest request)
        {
            CustomerOrderRecord? order = null;
            if (!string.IsNullOrWhiteSpace(request.OrderId))
                order = await FindOrder(request.OrderId);
            if (order == null && !string.IsNullOrWhiteSpace(request.OrderCode))
                order = await FindOrder(request.OrderCode);
            if (order == null && !request.Amount.HasValue)
                return BadRequest(new { success = false, message = "Thiếu thông tin đơn hàng hoặc số tiền cần tạo mã QR." });
            if (request.Amount.HasValue && request.Amount.Value <= 0)
                return BadRequest(new { success = false, message = "Số tiền tạo mã QR phải lớn hơn 0." });
            if (order != null && !User.IsInRole("ADMIN") && !await OwnsOrder(order))
                return Forbid();

            var details = await GetBankDetails();
            if (details == null)
                return StatusCode(503, new { success = false, message = "Thông tin tài khoản nhận thanh toán chưa được cấu hình." });
            return Ok(new { success = true, data = CreatePaymentQr(details, order, request.Amount) });
        }

        [Authorize]
        [HttpPost("{id}/confirm-payment")]
        public async Task<IActionResult> ConfirmPayment(string id, [FromBody] ConfirmPaymentRequest request)
        {
            var order = await FindOrder(id);
            if (order == null) return NotFound(new { success = false, message = "Không tìm thấy đơn hàng." });
            if (!User.IsInRole("ADMIN") && !await OwnsOrder(order)) return Forbid();
            if (!order.IsPaid)
            {
                order.IsPaid = true;
                order.PaymentStatus = "da_thanh_toan";
                order.PaidAt = DateTime.UtcNow;
                if (order.Status == "cho_xac_nhan") order.Status = "da_xac_nhan";
                order.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync();
                await AddNotification("admin", null, null, null,
                    $"Đã xác nhận thanh toán {order.OrderCode}",
                    request.Note ?? $"Khách hàng xác nhận đã chuyển khoản {order.TotalAmount:N0} đ.",
                    "order_paid", order.OrderId.ToString(), order.OrderCode);
            }
            await _db.Entry(order).Collection(item => item.Items).LoadAsync();
            return Ok(new { success = true, data = ToResponse(order), message = "Đã xác nhận thanh toán." });
        }

        [Authorize(Roles = "CUSTOMER")]
        [HttpGet("my")]
        public async Task<IActionResult> GetMine()
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId))
                return Unauthorized(new { success = false, message = "Phiên đăng nhập khách hàng không hợp lệ." });
            var orders = await _db.CustomerOrders.AsNoTracking().Include(item => item.Items)
                .Where(item => item.CustomerId == customerId)
                .OrderByDescending(item => item.CreatedAt).ToListAsync();
            return Ok(new { success = true, data = orders.Select(ToResponse) });
        }

        [AllowAnonymous]
        [HttpGet("lookup")]
        public async Task<IActionResult> Lookup([FromQuery] string code, [FromQuery] string phone)
        {
            var orders = await _db.CustomerOrders.AsNoTracking().Include(item => item.Items)
                .Where(item => item.OrderCode == code && item.PhoneNumber == phone)
                .ToListAsync();
            return Ok(new { success = true, data = orders.Select(ToResponse) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpGet("export/excel")]
        public async Task<IActionResult> ExportExcel()
        {
            var orders = await _db.CustomerOrders.AsNoTracking().Include(item => item.Items)
                .OrderByDescending(item => item.CreatedAt).ToListAsync();
            var rows = new List<string> { "Ma don hang,Khach hang,So dien thoai,Trang thai,Thanh toan,Tong tien,Ngay tao" };
            rows.AddRange(orders.Select(order => string.Join(",", new[]
            {
                order.OrderCode, order.CustomerName, order.PhoneNumber, order.Status,
                order.PaymentStatus, order.TotalAmount.ToString("0.00"), order.CreatedAt.ToString("O")
            }.Select(CsvEscape))));
            var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(string.Join("\r\n", rows))).ToArray();
            return File(bytes, "text/csv; charset=utf-8", $"NamViet_DonHang_{DateTime.UtcNow:yyyyMMddHHmmss}.csv");
        }

        [Authorize(Roles = "ADMIN")]
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] string? status,
            [FromQuery] string? search,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            var query = _db.CustomerOrders.AsNoTracking().AsQueryable();
            if (!string.IsNullOrWhiteSpace(status)) query = query.Where(item => item.Status == status);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query = query.Where(item => item.OrderCode.Contains(term) || item.CustomerName.Contains(term) || item.PhoneNumber.Contains(term));
            }
            if (startDate.HasValue) query = query.Where(item => item.CreatedAt >= startDate.Value);
            if (endDate.HasValue) query = query.Where(item => item.CreatedAt < endDate.Value.Date.AddDays(1));
            var orders = await query.Include(item => item.Items).OrderByDescending(item => item.CreatedAt).ToListAsync();
            return Ok(new { success = true, data = orders.Select(ToResponse), total = orders.Count });
        }

        [Authorize]
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(string id)
        {
            var order = await FindOrder(id);
            if (order == null) return NotFound(new { success = false, message = "Không tìm thấy đơn hàng." });
            if (!User.IsInRole("ADMIN") && !await OwnsOrder(order)) return Forbid();
            await _db.Entry(order).Collection(item => item.Items).LoadAsync();
            return Ok(new { success = true, data = ToResponse(order) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdateOrderStatusRequest request)
        {
            var order = await FindOrder(id);
            if (order == null) return NotFound(new { success = false, message = "Không tìm thấy đơn hàng." });
            if (!new[] { "cho_xac_nhan", "da_xac_nhan", "dang_giao_hang", "da_giao_hang", "da_huy" }.Contains(request.Status))
                return BadRequest(new { success = false, message = "Trạng thái đơn hàng không hợp lệ." });
            order.Status = request.Status;
            if (request.Status == "da_giao_hang")
            {
                order.IsPaid = true;
                order.PaymentStatus = "da_thanh_toan";
                order.PaidAt ??= DateTime.UtcNow;
            }
            order.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            await _db.Entry(order).Collection(item => item.Items).LoadAsync();
            return Ok(new { success = true, data = ToResponse(order) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateDetails(string id, [FromBody] UpdateOrderDetailsRequest request)
        {
            var order = await FindOrder(id);
            if (order == null) return NotFound(new { success = false, message = "Không tìm thấy đơn hàng." });
            if (request.InternalNotes != null) order.InternalNotes = request.InternalNotes;
            if (request.Notes != null) order.Notes = request.Notes;
            if (request.Address != null) order.Address = request.Address;
            if (request.IsPaid.HasValue)
            {
                order.IsPaid = request.IsPaid.Value;
                order.PaymentStatus = request.IsPaid.Value ? "da_thanh_toan" : "chua_thanh_toan";
                order.PaidAt = request.IsPaid.Value ? order.PaidAt ?? DateTime.UtcNow : null;
            }
            order.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            await _db.Entry(order).Collection(item => item.Items).LoadAsync();
            return Ok(new { success = true, data = ToResponse(order) });
        }

        [Authorize(Roles = "ADMIN")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var order = await FindOrder(id);
            if (order == null) return NotFound(new { success = false, message = "Không tìm thấy đơn hàng." });
            _db.CustomerOrders.Remove(order);
            await _db.SaveChangesAsync();
            return Ok(new { success = true });
        }

        internal static object ToResponse(CustomerOrderRecord order) => new
        {
            id = order.OrderId.ToString(),
            order.OrderCode,
            customerId = order.CustomerId?.ToString(),
            order.CustomerName,
            order.PhoneNumber,
            order.Email,
            order.CompanyName,
            order.TaxCode,
            order.Address,
            order.Notes,
            order.PaymentMethod,
            order.PaymentStatus,
            order.IsPaid,
            order.PaidAt,
            order.Status,
            items = order.Items.Select(item => new
            {
                id = item.OrderItemId.ToString(),
                productId = item.ProductId?.ToString(),
                item.ProductCode,
                item.ProductName,
                item.ImageUrl,
                item.PackagingType,
                item.Price,
                item.Quantity,
                item.Unit,
                item.LineTotal
            }),
            order.Subtotal,
            order.ShippingFee,
            order.Discount,
            order.TotalAmount,
            order.InternalNotes,
            order.CreatedAt,
            order.UpdatedAt
        };

        private async Task<CustomerOrderRecord?> FindOrder(string id)
        {
            if (int.TryParse(id, out var orderId))
                return await _db.CustomerOrders.Include(item => item.Items).FirstOrDefaultAsync(item => item.OrderId == orderId);
            return await _db.CustomerOrders.Include(item => item.Items).FirstOrDefaultAsync(item => item.OrderCode == id);
        }

        private async Task<bool> OwnsOrder(CustomerOrderRecord order)
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId)) return false;
            if (order.CustomerId == customerId) return true;
            return await _db.CustomerAccounts.AnyAsync(item => item.CustomerId == customerId && item.PhoneNumber == order.PhoneNumber);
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
                ChannelStatusJson = JsonSerializer.Serialize(new { inApp = true, email = "skipped", phoneDispatch = "logged" })
            });
            await _db.SaveChangesAsync();
        }

        private async Task<object> BuildPaymentQr(CustomerOrderRecord order)
        {
            var bank = await GetBankDetails();
            if (bank == null) throw new InvalidOperationException("Thông tin tài khoản nhận thanh toán chưa được cấu hình.");
            return CreatePaymentQr(bank, order, null);
        }

        private async Task<BankDetails?> GetBankDetails()
        {
            var profile = await _db.CompanyProfiles.AsNoTracking().OrderBy(item => item.CompanyProfileId).FirstOrDefaultAsync();
            if (profile == null) return null;
            try
            {
                using var document = JsonDocument.Parse(profile.ProfileJson);
                var root = document.RootElement;
                var bankName = ReadString(root, "bankName");
                var bankCode = ReadString(root, "bankCode");
                var bankBin = ReadString(root, "bankBin");
                var accountNo = ReadString(root, "bankAccountNo");
                var accountName = ReadString(root, "bankAccountName");
                return new BankDetails(bankName, bankCode, bankBin, accountNo, accountName);
            }
            catch (JsonException)
            {
                return null;
            }
        }

        private object CreatePaymentQr(BankDetails bank, CustomerOrderRecord? order, decimal? amount)
        {
            var paymentAmount = order?.TotalAmount ?? amount ?? 0;
            var orderCode = order?.OrderCode ?? "THANHTOAN";
            var accountName = Uri.EscapeDataString(bank.AccountName);
            var transfer = Uri.EscapeDataString(orderCode);
            var imageUrl = $"https://img.vietqr.io/image/{Uri.EscapeDataString(bank.BankBin)}-{Uri.EscapeDataString(bank.AccountNo)}-compact2.png?amount={paymentAmount:0}&addInfo={transfer}&accountName={accountName}";
            return new
            {
                orderId = order?.OrderId.ToString() ?? string.Empty,
                orderCode,
                amount = paymentAmount,
                bankName = bank.BankName,
                bankCode = bank.BankCode,
                bankBin = bank.BankBin,
                accountNo = bank.AccountNo,
                accountName = bank.AccountName,
                transferContent = orderCode,
                vietqrImageUrl = imageUrl,
                qrDataUrl = imageUrl,
                emvPayload = string.Empty
            };
        }

        private static string ReadString(JsonElement root, string propertyName) =>
            root.TryGetProperty(propertyName, out var value) ? value.GetString() ?? string.Empty : string.Empty;

        private static bool TryParseProductId(JsonElement value, out int productId)
        {
            if (value.ValueKind == JsonValueKind.Number) return value.TryGetInt32(out productId);
            return int.TryParse(value.ToString(), out productId);
        }

        private static string CsvEscape(string value) => $"\"{value.Replace("\"", "\"\"")}\"";

        private sealed record BankDetails(string BankName, string BankCode, string BankBin, string AccountNo, string AccountName);

        public class CreateOrderRequest
        {
            public string CustomerName { get; set; } = string.Empty;
            public string PhoneNumber { get; set; } = string.Empty;
            public string? Email { get; set; }
            public string? CompanyName { get; set; }
            public string? TaxCode { get; set; }
            public string Address { get; set; } = string.Empty;
            public string? Notes { get; set; }
            public string PaymentMethod { get; set; } = "cod";
            public List<CreateOrderItemRequest> Items { get; set; } = new();
        }

        public class CreateOrderItemRequest
        {
            public JsonElement ProductId { get; set; }
            public string? ProductCode { get; set; }
            public string? ProductName { get; set; }
            public string? ImageUrl { get; set; }
            public string? PackagingType { get; set; }
            public decimal Price { get; set; }
            public decimal Quantity { get; set; }
            public string? Unit { get; set; }
        }

        public class PaymentQrRequest
        {
            public string? OrderId { get; set; }
            public string? OrderCode { get; set; }
            public decimal? Amount { get; set; }
        }

        public class ConfirmPaymentRequest
        {
            public string? Note { get; set; }
        }

        public class UpdateOrderStatusRequest
        {
            public string Status { get; set; } = string.Empty;
            public string? Note { get; set; }
        }

        public class UpdateOrderDetailsRequest
        {
            public string? InternalNotes { get; set; }
            public bool? IsPaid { get; set; }
            public string? Notes { get; set; }
            public string? Address { get; set; }
        }
    }
}
