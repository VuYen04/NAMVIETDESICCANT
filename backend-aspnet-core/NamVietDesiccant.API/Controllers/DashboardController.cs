using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Services;

namespace NamVietDesiccant.API.Controllers
{
    [ApiController]
    [Route("api/dashboard")]
    [Authorize(Roles = "ADMIN")]
    public class DashboardController : ControllerBase
    {
        private readonly NamVietDbContext _db;

        public DashboardController(NamVietDbContext db)
        {
            _db = db;
        }

        [HttpGet("summary")]
        public async Task<IActionResult> Summary()
        {
            var totalProducts = await _db.Products.CountAsync();
            var activeProducts = await _db.Products.CountAsync(item => item.IsActive);
            var totalCategories = await _db.Categories.CountAsync();
            var totalQuotations = await _db.Quotations.CountAsync();
            var newQuotations = await _db.Quotations.CountAsync(item => item.Status == "moi_tiep_nhan");
            var processingQuotations = await _db.Quotations.CountAsync(item => item.Status == "dang_xu_ly");
            var completedQuotations = await _db.Quotations.CountAsync(item => item.Status == "da_hoan_thanh");
            var totalContactMessages = await _db.ContactMessages.CountAsync();
            var totalOrders = await _db.CustomerOrders.CountAsync();
            var pendingOrders = await _db.CustomerOrders.CountAsync(item => item.Status == "cho_xac_nhan");
            var completedOrders = await _db.CustomerOrders.CountAsync(item => item.Status == "da_giao_hang");
            var totalRevenue = await _db.CustomerOrders.Where(item => item.IsPaid).SumAsync(item => (decimal?)item.TotalAmount) ?? 0;
            var unreadNotifications = await _db.PortalNotifications.CountAsync(item => item.RecipientType == "admin" && !item.IsRead);
            var quotations = await _db.Quotations.AsNoTracking()
                .Include(item => item.Items).Include(item => item.StatusHistories)
                .OrderByDescending(item => item.CreatedAt).Take(5).ToListAsync();
            var orders = await _db.CustomerOrders.AsNoTracking()
                .Include(item => item.Items)
                .OrderByDescending(item => item.CreatedAt).Take(5).ToListAsync();

            return Ok(new
            {
                success = true,
                data = new
                {
                    totalProducts,
                    activeProducts,
                    totalCategories,
                    newQuotations,
                    urgentQuotations = await _db.Quotations.CountAsync(item => item.IsUrgent && item.Status != "da_hoan_thanh" && item.Status != "da_huy"),
                    processingQuotations,
                    completedQuotations,
                    totalQuotations,
                    totalContactMessages,
                    totalOrders,
                    pendingOrders,
                    completedOrders,
                    totalRevenue,
                    unreadAdminNotifications = unreadNotifications,
                    recentQuotations = quotations.Select(QuotationResponseMapper.ToResponse),
                    recentOrders = orders.Select(OrdersController.ToResponse)
                }
            });
        }
    }
}
