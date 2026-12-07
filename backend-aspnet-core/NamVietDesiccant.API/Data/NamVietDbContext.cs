
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Models;

namespace NamVietDesiccant.API.Data
{
    public class NamVietDbContext : DbContext
    {
        public NamVietDbContext(
            DbContextOptions<NamVietDbContext> options
        ) : base(options)
        {
        }

        public DbSet<Category> Categories => Set<Category>();
        public DbSet<Product> Products => Set<Product>();
        public DbSet<ProductTechnicalSpec> ProductTechnicalSpecs => Set<ProductTechnicalSpec>();
        public DbSet<ProductPrice> ProductPrices => Set<ProductPrice>();
        public DbSet<ProductPackagingOption> ProductPackagingOptions => Set<ProductPackagingOption>();
        public DbSet<Quotation> Quotations => Set<Quotation>();
        public DbSet<QuotationItem> QuotationItems => Set<QuotationItem>();
        public DbSet<QuotationStatusHistory> QuotationStatusHistories => Set<QuotationStatusHistory>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<AdminUser> AdminUsers => Set<AdminUser>();
        public DbSet<CustomerAccount> CustomerAccounts => Set<CustomerAccount>();
        public DbSet<SalesStaffAccount> SalesStaffAccounts => Set<SalesStaffAccount>();
        public DbSet<CustomerOrderRecord> CustomerOrders => Set<CustomerOrderRecord>();
        public DbSet<CustomerOrderItemRecord> CustomerOrderItems => Set<CustomerOrderItemRecord>();
        public DbSet<PortalNotification> PortalNotifications => Set<PortalNotification>();
        public DbSet<CustomerTestimonialRecord> CustomerTestimonials => Set<CustomerTestimonialRecord>();
        public DbSet<CompanyProfileRecord> CompanyProfiles => Set<CompanyProfileRecord>();
        public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Category>()
                .HasIndex(c => c.CategoryCode)
                .IsUnique();

            modelBuilder.Entity<Category>()
                .HasIndex(c => c.Slug)
                .IsUnique();

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.ProductCode)
                .IsUnique();

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.Slug)
                .IsUnique();

            modelBuilder.Entity<Quotation>()
                .HasIndex(q => q.RequestCode)
                .IsUnique();

            modelBuilder.Entity<AdminUser>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<CustomerAccount>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<CustomerAccount>()
                .HasIndex(u => u.PhoneNumber)
                .IsUnique();

            modelBuilder.Entity<SalesStaffAccount>()
                .HasIndex(u => u.PhoneNumber)
                .IsUnique();

            modelBuilder.Entity<SalesStaffAccount>()
                .HasIndex(u => u.Email)
                .IsUnique()
                .HasFilter("[Email] IS NOT NULL");

            modelBuilder.Entity<CustomerOrderRecord>()
                .HasIndex(o => o.OrderCode)
                .IsUnique();

            modelBuilder.Entity<CustomerOrderItemRecord>()
                .HasOne(i => i.Order)
                .WithMany(o => o.Items)
                .HasForeignKey(i => i.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<CustomerOrderItemRecord>()
                .Property(i => i.Quantity)
                .HasPrecision(18, 3);

            modelBuilder.Entity<Role>()
                .HasIndex(r => r.RoleCode)
                .IsUnique();

            modelBuilder.Entity<ProductPrice>()
                .Property(p => p.Price)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Product>()
                .Property(p => p.BasePrice)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Quotation>()
                .Property(q => q.QuotedTotalAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<QuotationItem>()
                .Property(q => q.Quantity)
                .HasPrecision(18, 3);

            modelBuilder.Entity<QuotationItem>()
                .Property(q => q.TargetPrice)
                .HasPrecision(18, 2);
	    modelBuilder.Entity<ContactMessage>()
    		.Property(m => m.Status)
    		.HasDefaultValue("moi");

 modelBuilder.Entity<AdminUser>()
    .HasOne(u => u.Role)
    .WithMany(r => r.AdminUsers)
    .HasForeignKey(u => u.RoleId)
    .OnDelete(DeleteBehavior.NoAction);

modelBuilder.Entity<Product>()
    .HasOne(p => p.Category)
    .WithMany(c => c.Products)
    .HasForeignKey(p => p.CategoryId)
    .OnDelete(DeleteBehavior.NoAction);

modelBuilder.Entity<QuotationItem>()
    .HasOne(q => q.Product)
    .WithMany()
    .HasForeignKey(q => q.ProductId)
    .OnDelete(DeleteBehavior.SetNull);

modelBuilder.Entity<QuotationItem>()
    .HasOne(q => q.Quotation)
    .WithMany(q => q.Items)
    .HasForeignKey(q => q.QuotationId)
    .OnDelete(DeleteBehavior.Cascade);

modelBuilder.Entity<QuotationStatusHistory>()
    .HasOne(h => h.Quotation)
    .WithMany(q => q.StatusHistories)
    .HasForeignKey(h => h.QuotationId)
    .OnDelete(DeleteBehavior.Cascade);
modelBuilder.Entity<AdminUser>()
    .HasOne(u => u.Role)
    .WithMany(r => r.AdminUsers)
    .HasForeignKey(u => u.RoleId)
    .OnDelete(DeleteBehavior.NoAction);

modelBuilder.Entity<Product>()
    .HasOne(p => p.Category)
    .WithMany(c => c.Products)
    .HasForeignKey(p => p.CategoryId)
    .OnDelete(DeleteBehavior.NoAction);

modelBuilder.Entity<ProductTechnicalSpec>()
    .HasOne(s => s.Product)
    .WithMany(p => p.TechnicalSpecs)
    .HasForeignKey(s => s.ProductId)
    .OnDelete(DeleteBehavior.Cascade);

modelBuilder.Entity<ProductPrice>()
    .HasOne(p => p.Product)
    .WithMany(product => product.Prices)
    .HasForeignKey(p => p.ProductId)
    .OnDelete(DeleteBehavior.Cascade);

modelBuilder.Entity<ProductPackagingOption>()
    .HasOne(p => p.Product)
    .WithMany(product => product.PackagingOptions)
    .HasForeignKey(p => p.ProductId)
    .OnDelete(DeleteBehavior.Cascade);

modelBuilder.Entity<QuotationItem>()
    .HasOne(item => item.Quotation)
    .WithMany(q => q.Items)
    .HasForeignKey(item => item.QuotationId)
    .OnDelete(DeleteBehavior.Cascade);

modelBuilder.Entity<QuotationItem>()
    .HasOne(item => item.Product)
    .WithMany()
    .HasForeignKey(item => item.ProductId)
    .OnDelete(DeleteBehavior.SetNull);

modelBuilder.Entity<QuotationStatusHistory>()
    .HasOne(h => h.Quotation)
    .WithMany(q => q.StatusHistories)
    .HasForeignKey(h => h.QuotationId)
    .OnDelete(DeleteBehavior.Cascade);

// ========================================
// DEFAULT CONSTRAINTS
// Match existing SQL Server schema
// ========================================

// AdminUsers
modelBuilder.Entity<AdminUser>()
    .Property(u => u.IsActive)
    .HasDefaultValue(true);

modelBuilder.Entity<AdminUser>()
    .Property(u => u.CreatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

modelBuilder.Entity<AdminUser>()
    .Property(u => u.UpdatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

// Categories
modelBuilder.Entity<Category>()
    .Property(c => c.OrderIndex)
    .HasDefaultValue(1);

modelBuilder.Entity<Category>()
    .Property(c => c.IsActive)
    .HasDefaultValue(true);

modelBuilder.Entity<Category>()
    .Property(c => c.CreatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

modelBuilder.Entity<Category>()
    .Property(c => c.UpdatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

// ContactMessages
modelBuilder.Entity<ContactMessage>()
    .Property(m => m.Status)
    .HasDefaultValue("moi");

modelBuilder.Entity<ContactMessage>()
    .Property(m => m.CreatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

// ProductPrices
modelBuilder.Entity<ProductPrice>()
    .Property(p => p.MinQuantity)
    .HasDefaultValue(1);

modelBuilder.Entity<ProductPrice>()
    .Property(p => p.Unit)
    .HasDefaultValue("kg");

modelBuilder.Entity<ProductPrice>()
    .Property(p => p.CreatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

// Products
modelBuilder.Entity<Product>()
    .Property(p => p.PriceUnit)
    .HasDefaultValue("kg");

modelBuilder.Entity<Product>()
    .Property(p => p.StockStatus)
    .HasDefaultValue("in_stock");

modelBuilder.Entity<Product>()
    .Property(p => p.IsFeatured)
    .HasDefaultValue(false);

modelBuilder.Entity<Product>()
    .Property(p => p.IsActive)
    .HasDefaultValue(true);

modelBuilder.Entity<Product>()
    .Property(p => p.CreatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

modelBuilder.Entity<Product>()
    .Property(p => p.UpdatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

// ProductTechnicalSpecs
modelBuilder.Entity<ProductTechnicalSpec>()
    .Property(s => s.OrderIndex)
    .HasDefaultValue(1);

// QuotationItems
modelBuilder.Entity<QuotationItem>()
    .Property(i => i.Quantity)
    .HasDefaultValue(1);

modelBuilder.Entity<QuotationItem>()
    .Property(i => i.Unit)
    .HasDefaultValue("kg");

// Quotations
modelBuilder.Entity<Quotation>()
    .Property(q => q.Status)
    .HasDefaultValue("moi_tiep_nhan");

modelBuilder.Entity<Quotation>()
    .Property(q => q.CreatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

modelBuilder.Entity<Quotation>()
    .Property(q => q.UpdatedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");

// QuotationStatusHistories
modelBuilder.Entity<QuotationStatusHistory>()
    .Property(h => h.ChangedAt)
    .HasDefaultValueSql("SYSUTCDATETIME()");
        }
    }
}
