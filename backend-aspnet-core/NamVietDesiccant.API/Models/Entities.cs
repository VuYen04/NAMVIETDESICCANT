
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace NamVietDesiccant.API.Models
{
    [Table("Categories")]
    public class Category
    {
        [Key]
        public int CategoryId { get; set; }

        [Required, MaxLength(50)]
        public string CategoryCode { get; set; } = string.Empty;

        [Required, MaxLength(200)]
        public string Name { get; set; } = string.Empty;

        [Required, MaxLength(250)]
        public string Slug { get; set; } = string.Empty;

        public string? Description { get; set; }

        [MaxLength(50)]
        public string? IconName { get; set; }

        public int OrderIndex { get; set; } = 1;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public virtual ICollection<Product> Products { get; set; } = new List<Product>();
    }

    [Table("Products")]
    public class Product
    {
        [Key]
        public int ProductId { get; set; }

        [Required]
        public int CategoryId { get; set; }

        [Required, MaxLength(50)]
        public string ProductCode { get; set; } = string.Empty;

        [Required, MaxLength(255)]
        public string Name { get; set; } = string.Empty;

        [Required, MaxLength(300)]
        public string Slug { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? ShortDescription { get; set; }

        public string? Description { get; set; }

        [Required, MaxLength(500)]
        public string ImageUrl { get; set; } = string.Empty;

        [Column(TypeName = "decimal(18,2)")]
        public decimal? BasePrice { get; set; }

        [Required, MaxLength(50)]
        public string PriceUnit { get; set; } = "kg";

        [Required, MaxLength(50)]
        public string StockStatus { get; set; } = "in_stock";

        [MaxLength(255)]
        public string? StockQuantityNote { get; set; }

        public string? StorageInstructions { get; set; }

        public bool IsFeatured { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(CategoryId))]
        public virtual Category? Category { get; set; }

        public virtual ICollection<ProductTechnicalSpec> TechnicalSpecs { get; set; }
            = new List<ProductTechnicalSpec>();

        public virtual ICollection<ProductPrice> Prices { get; set; }
            = new List<ProductPrice>();

        public virtual ICollection<ProductPackagingOption> PackagingOptions { get; set; }
            = new List<ProductPackagingOption>();
    }

    [Table("ProductTechnicalSpecs")]
    public class ProductTechnicalSpec
    {
        [Key]
        public int SpecId { get; set; }

        public int ProductId { get; set; }

        [Required, MaxLength(150)]
        public string PropertyName { get; set; } = string.Empty;

        [Required, MaxLength(255)]
        public string PropertyValue { get; set; } = string.Empty;

        public int OrderIndex { get; set; } = 1;

        [ForeignKey(nameof(ProductId))]
        public virtual Product? Product { get; set; }
    }

    [Table("ProductPrices")]
    public class ProductPrice
    {
        [Key]
        public int PriceId { get; set; }

        public int ProductId { get; set; }

        [Required, MaxLength(150)]
        public string TierName { get; set; } = string.Empty;

        public int MinQuantity { get; set; } = 1;
        public int? MaxQuantity { get; set; }

        [Required, MaxLength(50)]
        public string Unit { get; set; } = "kg";

        [Column(TypeName = "decimal(18,2)")]
        public decimal? Price { get; set; }

        [MaxLength(255)]
        public string? Note { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(ProductId))]
        public virtual Product? Product { get; set; }
    }

    [Table("ProductPackagingOptions")]
    public class ProductPackagingOption
    {
        [Key]
        public int PackagingId { get; set; }

        public int ProductId { get; set; }

        [Required, MaxLength(150)]
        public string SizeLabel { get; set; } = string.Empty;

        [Required, MaxLength(255)]
        public string PackagingMaterial { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string PackingType { get; set; } = string.Empty;

        [ForeignKey(nameof(ProductId))]
        public virtual Product? Product { get; set; }
    }

    [Table("Quotations")]
    public class Quotation
    {
        [Key]
        public int QuotationId { get; set; }

        [Required, MaxLength(50)]
        public string RequestCode { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string CustomerName { get; set; } = string.Empty;

        [Required, MaxLength(200)]
        public string CompanyName { get; set; } = string.Empty;

        [Required, MaxLength(20)]
        public string PhoneNumber { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string Email { get; set; } = string.Empty;

        [Required, MaxLength(300)]
        public string Address { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? IntendedUse { get; set; }

        public string? TechnicalRequirements { get; set; }
        public string? AdditionalNotes { get; set; }

        [MaxLength(500)]
        public string? AttachmentPath { get; set; }

        public int? CustomerId { get; set; }
        public int? AssignedStaffId { get; set; }
        public bool IsUrgent { get; set; }

        [Required, MaxLength(50)]
        public string Status { get; set; } = "moi_tiep_nhan";

        public string? InternalNotes { get; set; }
        public string? AdminReplyNote { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal? QuotedTotalAmount { get; set; }

        [MaxLength(150)]
        public string? AssignedStaff { get; set; }

        public DateTime? QuotedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public virtual ICollection<QuotationItem> Items { get; set; }
            = new List<QuotationItem>();

        public virtual ICollection<QuotationStatusHistory> StatusHistories { get; set; }
            = new List<QuotationStatusHistory>();
    }

    [Table("QuotationItems")]
    public class QuotationItem
    {
        [Key]
        public int QuotationItemId { get; set; }

        public int QuotationId { get; set; }
        public int? ProductId { get; set; }

        [Required, MaxLength(50)]
        public string ProductCode { get; set; } = string.Empty;

        [Required, MaxLength(255)]
        public string ProductName { get; set; } = string.Empty;

        [MaxLength(150)]
        public string? PackagingType { get; set; }

        [Column(TypeName = "decimal(18,3)")]
        public decimal Quantity { get; set; } = 1;

        [Required, MaxLength(50)]
        public string Unit { get; set; } = "kg";

        [Column(TypeName = "decimal(18,2)")]
        public decimal? TargetPrice { get; set; }

        [MaxLength(255)]
        public string? ItemNote { get; set; }

        [ForeignKey(nameof(QuotationId))]
        public virtual Quotation? Quotation { get; set; }

	[ForeignKey(nameof(ProductId))]
	public virtual Product? Product { get; set; }
    }

    [Table("QuotationStatusHistories")]
    public class QuotationStatusHistory
    {
        [Key]
        public int HistoryId { get; set; }

        public int QuotationId { get; set; }

        [Required, MaxLength(50)]
        public string Status { get; set; } = string.Empty;

        [MaxLength(150)]
        public string? ChangedBy { get; set; }

        [MaxLength(500)]
        public string? Note { get; set; }

        public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(QuotationId))]
        public virtual Quotation? Quotation { get; set; }
    }

    [Table("Roles")]
    public class Role
    {
        [Key]
        public int RoleId { get; set; }

        [Required, MaxLength(50)]
        public string RoleCode { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string RoleName { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? Description { get; set; }

        public virtual ICollection<AdminUser> AdminUsers { get; set; }
            = new List<AdminUser>();
    }

    [Table("AdminUsers")]
    public class AdminUser
    {
        [Key]
        public int UserId { get; set; }

        public int RoleId { get; set; }

        [Required, MaxLength(150)]
        public string Email { get; set; } = string.Empty;

        [Required, MaxLength(500)]
        public string PasswordHash { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string Salt { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? PhoneNumber { get; set; }

        public bool IsActive { get; set; } = true;
        public DateTime? LastLoginAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(RoleId))]
        public virtual Role? Role { get; set; }
    }

    [Table("CustomerAccounts")]
    public class CustomerAccount
    {
        [Key]
        public int CustomerId { get; set; }

        [Required, MaxLength(150)]
        public string FullName { get; set; } = string.Empty;

        [Required, MaxLength(20)]
        public string PhoneNumber { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string Email { get; set; } = string.Empty;

        [MaxLength(200)]
        public string? CompanyName { get; set; }

        [MaxLength(50)]
        public string? TaxCode { get; set; }

        [MaxLength(300)]
        public string? Address { get; set; }

        [Required, MaxLength(500)]
        public string PasswordHash { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string Salt { get; set; } = string.Empty;

        public bool IsActive { get; set; } = true;
        public DateTime? LastLoginAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }

    [Table("SalesStaffAccounts")]
    public class SalesStaffAccount
    {
        [Key]
        public int StaffId { get; set; }

        [Required, MaxLength(150)]
        public string FullName { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string RoleTitle { get; set; } = string.Empty;

        [Required, MaxLength(20)]
        public string PhoneNumber { get; set; } = string.Empty;

        [MaxLength(255)]
        public string? ZaloUrl { get; set; }

        [MaxLength(150)]
        public string? Email { get; set; }

        [Required, MaxLength(150)]
        public string Region { get; set; } = string.Empty;

        public bool IsActive { get; set; } = true;
        public bool IsDefault { get; set; }

        [Required, MaxLength(500)]
        public string PasswordHash { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string Salt { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }

    [Table("CustomerOrders")]
    public class CustomerOrderRecord
    {
        [Key]
        public int OrderId { get; set; }

        [Required, MaxLength(50)]
        public string OrderCode { get; set; } = string.Empty;

        public int? CustomerId { get; set; }

        [Required, MaxLength(150)]
        public string CustomerName { get; set; } = string.Empty;

        [Required, MaxLength(20)]
        public string PhoneNumber { get; set; } = string.Empty;

        [MaxLength(150)]
        public string? Email { get; set; }

        [MaxLength(200)]
        public string? CompanyName { get; set; }

        [MaxLength(50)]
        public string? TaxCode { get; set; }

        [Required, MaxLength(300)]
        public string Address { get; set; } = string.Empty;

        public string? Notes { get; set; }

        [Required, MaxLength(50)]
        public string PaymentMethod { get; set; } = "cod";

        [Required, MaxLength(50)]
        public string PaymentStatus { get; set; } = "chua_thanh_toan";

        public bool IsPaid { get; set; }
        public DateTime? PaidAt { get; set; }

        [Required, MaxLength(50)]
        public string Status { get; set; } = "cho_xac_nhan";

        [Column(TypeName = "decimal(18,2)")]
        public decimal Subtotal { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal ShippingFee { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Discount { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal TotalAmount { get; set; }

        public string? InternalNotes { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public virtual ICollection<CustomerOrderItemRecord> Items { get; set; } = new List<CustomerOrderItemRecord>();
    }

    [Table("CustomerOrderItems")]
    public class CustomerOrderItemRecord
    {
        [Key]
        public int OrderItemId { get; set; }

        public int OrderId { get; set; }
        public int? ProductId { get; set; }

        [Required, MaxLength(50)]
        public string ProductCode { get; set; } = string.Empty;

        [Required, MaxLength(255)]
        public string ProductName { get; set; } = string.Empty;

        [Required, MaxLength(500)]
        public string ImageUrl { get; set; } = string.Empty;

        [MaxLength(150)]
        public string? PackagingType { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal Price { get; set; }

        [Column(TypeName = "decimal(18,3)")]
        public decimal Quantity { get; set; }

        [Required, MaxLength(50)]
        public string Unit { get; set; } = "kg";

        [Column(TypeName = "decimal(18,2)")]
        public decimal LineTotal { get; set; }

        [ForeignKey(nameof(OrderId))]
        public virtual CustomerOrderRecord? Order { get; set; }
    }

    [Table("PortalNotifications")]
    public class PortalNotification
    {
        [Key]
        public int NotificationId { get; set; }

        [Required, MaxLength(20)]
        public string RecipientType { get; set; } = string.Empty;

        [MaxLength(50)]
        public string? RecipientId { get; set; }

        [MaxLength(20)]
        public string? RecipientPhone { get; set; }

        [MaxLength(150)]
        public string? RecipientEmail { get; set; }

        [Required, MaxLength(255)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Message { get; set; } = string.Empty;

        [Required, MaxLength(50)]
        public string Type { get; set; } = string.Empty;

        [MaxLength(50)]
        public string? RelatedId { get; set; }

        [MaxLength(50)]
        public string? RelatedCode { get; set; }

        public bool IsRead { get; set; }
        public string ChannelStatusJson { get; set; } = "{}";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    [Table("CustomerTestimonials")]
    public class CustomerTestimonialRecord
    {
        [Key]
        public int TestimonialId { get; set; }

        [Required, MaxLength(150)]
        public string CustomerName { get; set; } = string.Empty;

        [Required, MaxLength(200)]
        public string CompanyName { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string Position { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string Industry { get; set; } = string.Empty;

        [Required]
        public string Feedback { get; set; } = string.Empty;

        public int Rating { get; set; } = 5;
        public bool IsDisplayed { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    [Table("CompanyProfiles")]
    public class CompanyProfileRecord
    {
        [Key]
        public int CompanyProfileId { get; set; }

        [Required]
        public string ProfileJson { get; set; } = "{}";

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }

    [Table("ContactMessages")]
    public class ContactMessage
    {
        [Key]
        public int MessageId { get; set; }

        [Required, MaxLength(150)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(200)]
        public string? CompanyName { get; set; }

        [Required, MaxLength(20)]
        public string Phone { get; set; } = string.Empty;

        [Required, MaxLength(150)]
        public string Email { get; set; } = string.Empty;

        [Required, MaxLength(255)]
        public string Subject { get; set; } = string.Empty;

        [Required]
        public string Message { get; set; } = string.Empty;

        [Required, MaxLength(50)]
        public string Status { get; set; } = "moi";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
