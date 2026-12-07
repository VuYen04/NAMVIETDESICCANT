-- ==================================================================================
-- DATABASE INITIALIZATION SCRIPT: NamVietDesiccantDB
-- RDBMS: Microsoft SQL Server 2019 / 2022 / SQL Server Express
-- Entity Framework Core Compatible Relational Schema
-- ==================================================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'NamVietDesiccantDB')
BEGIN
    CREATE DATABASE NamVietDesiccantDB;
END
GO

USE NamVietDesiccantDB;
GO

-- 1. ROLES & ADMIN USERS
IF OBJECT_ID('dbo.AdminUsers', 'U') IS NOT NULL DROP TABLE dbo.AdminUsers;
IF OBJECT_ID('dbo.Roles', 'U') IS NOT NULL DROP TABLE dbo.Roles;

CREATE TABLE dbo.Roles (
    RoleId INT IDENTITY(1,1) PRIMARY KEY,
    RoleCode NVARCHAR(50) NOT NULL UNIQUE,
    RoleName NVARCHAR(100) NOT NULL,
    Description NVARCHAR(255) NULL
);

CREATE TABLE dbo.AdminUsers (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    RoleId INT NOT NULL,
    Email NVARCHAR(150) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(500) NOT NULL,
    Salt NVARCHAR(100) NOT NULL,
    FullName NVARCHAR(150) NOT NULL,
    PhoneNumber NVARCHAR(20) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    LastLoginAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_AdminUsers_Roles FOREIGN KEY (RoleId) REFERENCES dbo.Roles(RoleId)
);

CREATE INDEX IX_AdminUsers_Email ON dbo.AdminUsers(Email);

-- 2. CATEGORIES
IF OBJECT_ID('dbo.Categories', 'U') IS NOT NULL DROP TABLE dbo.Categories;

CREATE TABLE dbo.Categories (
    CategoryId INT IDENTITY(1,1) PRIMARY KEY,
    CategoryCode NVARCHAR(50) NOT NULL UNIQUE,
    Name NVARCHAR(200) NOT NULL,
    Slug NVARCHAR(250) NOT NULL UNIQUE,
    Description NVARCHAR(MAX) NULL,
    IconName NVARCHAR(50) NULL,
    OrderIndex INT NOT NULL DEFAULT 1,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE INDEX IX_Categories_Slug ON dbo.Categories(Slug);

-- 3. PRODUCTS
IF OBJECT_ID('dbo.Products', 'U') IS NOT NULL DROP TABLE dbo.Products;

CREATE TABLE dbo.Products (
    ProductId INT IDENTITY(1,1) PRIMARY KEY,
    CategoryId INT NOT NULL,
    ProductCode NVARCHAR(50) NOT NULL UNIQUE,
    Name NVARCHAR(255) NOT NULL,
    Slug NVARCHAR(300) NOT NULL UNIQUE,
    ShortDescription NVARCHAR(500) NULL,
    Description NVARCHAR(MAX) NULL,
    ImageUrl NVARCHAR(500) NOT NULL,
    BasePrice DECIMAL(18,2) NULL, -- NULL denotes 'Liên hệ để nhận báo giá'
    PriceUnit NVARCHAR(50) NOT NULL DEFAULT N'kg',
    StockStatus NVARCHAR(50) NOT NULL DEFAULT 'in_stock', -- in_stock, low_stock, out_of_stock, made_to_order
    StockQuantityNote NVARCHAR(255) NULL,
    StorageInstructions NVARCHAR(MAX) NULL,
    IsFeatured BIT NOT NULL DEFAULT 0,
    IsActive BIT NOT NULL DEFAULT 1, -- Soft delete flag
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_Products_Categories FOREIGN KEY (CategoryId) REFERENCES dbo.Categories(CategoryId)
);

CREATE INDEX IX_Products_CategoryId ON dbo.Products(CategoryId);
CREATE INDEX IX_Products_ProductCode ON dbo.Products(ProductCode);
CREATE INDEX IX_Products_Slug ON dbo.Products(Slug);
CREATE INDEX IX_Products_IsActive_IsFeatured ON dbo.Products(IsActive, IsFeatured);

-- 4. PRODUCT TECHNICAL SPECS
IF OBJECT_ID('dbo.ProductTechnicalSpecs', 'U') IS NOT NULL DROP TABLE dbo.ProductTechnicalSpecs;

CREATE TABLE dbo.ProductTechnicalSpecs (
    SpecId INT IDENTITY(1,1) PRIMARY KEY,
    ProductId INT NOT NULL,
    PropertyName NVARCHAR(150) NOT NULL,
    PropertyValue NVARCHAR(255) NOT NULL,
    OrderIndex INT NOT NULL DEFAULT 1,
    CONSTRAINT FK_ProductSpecs_Products FOREIGN KEY (ProductId) REFERENCES dbo.Products(ProductId) ON DELETE CASCADE
);

CREATE INDEX IX_ProductSpecs_ProductId ON dbo.ProductTechnicalSpecs(ProductId);

-- 5. PRODUCT PACKAGING OPTIONS
IF OBJECT_ID('dbo.ProductPackagingOptions', 'U') IS NOT NULL DROP TABLE dbo.ProductPackagingOptions;

CREATE TABLE dbo.ProductPackagingOptions (
    PackagingId INT IDENTITY(1,1) PRIMARY KEY,
    ProductId INT NOT NULL,
    SizeLabel NVARCHAR(150) NOT NULL,
    PackagingMaterial NVARCHAR(255) NOT NULL,
    PackingType NVARCHAR(150) NOT NULL,
    CONSTRAINT FK_ProductPackaging_Products FOREIGN KEY (ProductId) REFERENCES dbo.Products(ProductId) ON DELETE CASCADE
);

-- 6. PRODUCT PRICES & QUANTITY TIERS
IF OBJECT_ID('dbo.ProductPrices', 'U') IS NOT NULL DROP TABLE dbo.ProductPrices;

CREATE TABLE dbo.ProductPrices (
    PriceId INT IDENTITY(1,1) PRIMARY KEY,
    ProductId INT NOT NULL,
    TierName NVARCHAR(150) NOT NULL, -- Retail, Wholesale, Bulk
    MinQuantity INT NOT NULL DEFAULT 1,
    MaxQuantity INT NULL,
    Unit NVARCHAR(50) NOT NULL DEFAULT N'kg',
    Price DECIMAL(18,2) NULL, -- NULL = Liên hệ báo giá
    Note NVARCHAR(255) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_ProductPrices_Products FOREIGN KEY (ProductId) REFERENCES dbo.Products(ProductId) ON DELETE CASCADE
);

CREATE INDEX IX_ProductPrices_ProductId ON dbo.ProductPrices(ProductId);

-- 7. QUOTATIONS & QUOTATION ITEMS
IF OBJECT_ID('dbo.QuotationItems', 'U') IS NOT NULL DROP TABLE dbo.QuotationItems;
IF OBJECT_ID('dbo.QuotationStatusHistories', 'U') IS NOT NULL DROP TABLE dbo.QuotationStatusHistories;
IF OBJECT_ID('dbo.Quotations', 'U') IS NOT NULL DROP TABLE dbo.Quotations;

CREATE TABLE dbo.Quotations (
    QuotationId INT IDENTITY(1,1) PRIMARY KEY,
    RequestCode NVARCHAR(50) NOT NULL UNIQUE, -- NV-YYYYMM-XXXX
    CustomerName NVARCHAR(150) NOT NULL,
    CompanyName NVARCHAR(200) NOT NULL,
    PhoneNumber NVARCHAR(20) NOT NULL,
    Email NVARCHAR(150) NOT NULL,
    Address NVARCHAR(300) NOT NULL,
    IntendedUse NVARCHAR(500) NULL,
    TechnicalRequirements NVARCHAR(MAX) NULL,
    AdditionalNotes NVARCHAR(MAX) NULL,
    AttachmentPath NVARCHAR(500) NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT 'moi_tiep_nhan', 
    InternalNotes NVARCHAR(MAX) NULL,
    QuotedTotalAmount DECIMAL(18,2) NULL,
    AssignedStaff NVARCHAR(150) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE INDEX IX_Quotations_RequestCode ON dbo.Quotations(RequestCode);
CREATE INDEX IX_Quotations_Status ON dbo.Quotations(Status);
CREATE INDEX IX_Quotations_CreatedAt ON dbo.Quotations(CreatedAt);

CREATE TABLE dbo.QuotationItems (
    QuotationItemId INT IDENTITY(1,1) PRIMARY KEY,
    QuotationId INT NOT NULL,
    ProductId INT NULL, -- NULL allowed in case product was soft-deleted, info preserved
    ProductCode NVARCHAR(50) NOT NULL,
    ProductName NVARCHAR(255) NOT NULL,
    PackagingType NVARCHAR(150) NULL,
    Quantity DECIMAL(18,2) NOT NULL DEFAULT 1,
    Unit NVARCHAR(50) NOT NULL DEFAULT N'kg',
    TargetPrice DECIMAL(18,2) NULL,
    ItemNote NVARCHAR(255) NULL,
    CONSTRAINT FK_QuotationItems_Quotations FOREIGN KEY (QuotationId) REFERENCES dbo.Quotations(QuotationId) ON DELETE CASCADE,
    CONSTRAINT FK_QuotationItems_Products FOREIGN KEY (ProductId) REFERENCES dbo.Products(ProductId) ON DELETE SET NULL
);

CREATE INDEX IX_QuotationItems_QuotationId ON dbo.QuotationItems(QuotationId);

CREATE TABLE dbo.QuotationStatusHistories (
    HistoryId INT IDENTITY(1,1) PRIMARY KEY,
    QuotationId INT NOT NULL,
    Status NVARCHAR(50) NOT NULL,
    ChangedBy NVARCHAR(150) NULL,
    Note NVARCHAR(500) NULL,
    ChangedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_QuotationHistory_Quotations FOREIGN KEY (QuotationId) REFERENCES dbo.Quotations(QuotationId) ON DELETE CASCADE
);

-- 8. COMPANY INFORMATION
IF OBJECT_ID('dbo.CompanyInformation', 'U') IS NOT NULL DROP TABLE dbo.CompanyInformation;

CREATE TABLE dbo.CompanyInformation (
    CompanyId INT IDENTITY(1,1) PRIMARY KEY,
    CompanyName NVARCHAR(255) NOT NULL,
    BrandName NVARCHAR(100) NOT NULL,
    TaxCode NVARCHAR(50) NOT NULL,
    Headquarters NVARCHAR(300) NOT NULL,
    FactoryAddress NVARCHAR(300) NOT NULL,
    Hotline NVARCHAR(50) NOT NULL,
    BusinessPhone NVARCHAR(50) NOT NULL,
    SalesEmail NVARCHAR(100) NOT NULL,
    TechnicalEmail NVARCHAR(100) NOT NULL,
    BusinessHours NVARCHAR(200) NOT NULL,
    Website NVARCHAR(150) NOT NULL,
    ZaloPhone NVARCHAR(50) NOT NULL,
    ZaloUrl NVARCHAR(255) NOT NULL,
    MessengerUrl NVARCHAR(255) NOT NULL,
    FacebookUrl NVARCHAR(255) NOT NULL,
    GoogleMapsEmbed NVARCHAR(MAX) NOT NULL,
    IntroTitle NVARCHAR(300) NOT NULL,
    IntroText NVARCHAR(MAX) NOT NULL,
    Vision NVARCHAR(MAX) NOT NULL,
    Mission NVARCHAR(MAX) NOT NULL,
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- 9. CUSTOMER TESTIMONIALS & CONTACT MESSAGES
IF OBJECT_ID('dbo.CustomerTestimonials', 'U') IS NOT NULL DROP TABLE dbo.CustomerTestimonials;
IF OBJECT_ID('dbo.ContactMessages', 'U') IS NOT NULL DROP TABLE dbo.ContactMessages;

CREATE TABLE dbo.CustomerTestimonials (
    TestimonialId INT IDENTITY(1,1) PRIMARY KEY,
    CustomerName NVARCHAR(150) NOT NULL,
    CompanyName NVARCHAR(200) NOT NULL,
    Position NVARCHAR(150) NOT NULL,
    Industry NVARCHAR(150) NOT NULL,
    Feedback NVARCHAR(MAX) NOT NULL,
    Rating INT NOT NULL DEFAULT 5,
    IsDisplayed BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE dbo.ContactMessages (
    MessageId INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(150) NOT NULL,
    CompanyName NVARCHAR(200) NULL,
    Phone NVARCHAR(20) NOT NULL,
    Email NVARCHAR(150) NOT NULL,
    Subject NVARCHAR(255) NOT NULL,
    Message NVARCHAR(MAX) NOT NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT 'unread', -- unread, read, replied
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- ==================================================================================
-- SEED INITIAL DATA
-- ==================================================================================
INSERT INTO dbo.Roles (RoleCode, RoleName, Description)
VALUES 
('SUPER_ADMIN', N'Quản trị viên tối cao', N'Toàn quyền quản lý hệ thống'),
('SALES_MANAGER', N'Trưởng phòng kinh doanh', N'Quản lý báo giá và sản phẩm');

-- Default admin account: admin@namviet.vn / Admin@123456
INSERT INTO dbo.AdminUsers (RoleId, Email, PasswordHash, Salt, FullName, PhoneNumber, IsActive)
VALUES (
    1, 
    'admin@namviet.vn', 
    '5a4c9f1a0e5b3c8f8b8a7b9e3a6c5d1b7f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c', 
    'namviet_secure_salt_2026', 
    N'Quản Trị Viên Nam Việt', 
    '0963181111', 
    1
);

PRINT N'Database NamVietDesiccantDB successfully created and seeded.';
GO
