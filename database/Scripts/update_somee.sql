SET NOCOUNT ON;

IF OBJECT_ID(N'dbo.Quotations', N'U') IS NOT NULL
BEGIN
    IF COL_LENGTH(N'dbo.Quotations', N'CustomerId') IS NULL
        ALTER TABLE dbo.Quotations ADD CustomerId INT NULL;

    IF COL_LENGTH(N'dbo.Quotations', N'AssignedStaffId') IS NULL
        ALTER TABLE dbo.Quotations ADD AssignedStaffId INT NULL;

    IF COL_LENGTH(N'dbo.Quotations', N'IsUrgent') IS NULL
        ALTER TABLE dbo.Quotations ADD IsUrgent BIT NOT NULL
            CONSTRAINT DF_Quotations_IsUrgent DEFAULT (0);

    IF COL_LENGTH(N'dbo.Quotations', N'AdminReplyNote') IS NULL
        ALTER TABLE dbo.Quotations ADD AdminReplyNote NVARCHAR(MAX) NULL;

    IF COL_LENGTH(N'dbo.Quotations', N'QuotedAt') IS NULL
        ALTER TABLE dbo.Quotations ADD QuotedAt DATETIME2 NULL;
END;

IF OBJECT_ID(N'dbo.CustomerAccounts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerAccounts
    (
        CustomerId INT IDENTITY(1,1) NOT NULL,
        FullName NVARCHAR(150) NOT NULL,
        PhoneNumber NVARCHAR(20) NOT NULL,
        Email NVARCHAR(150) NOT NULL,
        CompanyName NVARCHAR(200) NULL,
        TaxCode NVARCHAR(50) NULL,
        Address NVARCHAR(300) NULL,
        PasswordHash NVARCHAR(500) NOT NULL,
        Salt NVARCHAR(100) NOT NULL,
        IsActive BIT NOT NULL,
        LastLoginAt DATETIME2 NULL,
        CreatedAt DATETIME2 NOT NULL,
        UpdatedAt DATETIME2 NOT NULL,
        CONSTRAINT PK_CustomerAccounts PRIMARY KEY (CustomerId)
    );
END;

IF OBJECT_ID(N'dbo.SalesStaffAccounts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.SalesStaffAccounts
    (
        StaffId INT IDENTITY(1,1) NOT NULL,
        FullName NVARCHAR(150) NOT NULL,
        RoleTitle NVARCHAR(150) NOT NULL,
        PhoneNumber NVARCHAR(20) NOT NULL,
        ZaloUrl NVARCHAR(255) NULL,
        Email NVARCHAR(150) NULL,
        Region NVARCHAR(150) NOT NULL,
        IsActive BIT NOT NULL,
        IsDefault BIT NOT NULL,
        PasswordHash NVARCHAR(500) NOT NULL,
        Salt NVARCHAR(100) NOT NULL,
        CreatedAt DATETIME2 NOT NULL,
        UpdatedAt DATETIME2 NOT NULL,
        CONSTRAINT PK_SalesStaffAccounts PRIMARY KEY (StaffId)
    );
END;

IF OBJECT_ID(N'dbo.CompanyProfiles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CompanyProfiles
    (
        CompanyProfileId INT IDENTITY(1,1) NOT NULL,
        ProfileJson NVARCHAR(MAX) NOT NULL,
        UpdatedAt DATETIME2 NOT NULL,
        CONSTRAINT PK_CompanyProfiles PRIMARY KEY (CompanyProfileId)
    );
END;

IF OBJECT_ID(N'dbo.PortalNotifications', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PortalNotifications
    (
        NotificationId INT IDENTITY(1,1) NOT NULL,
        RecipientType NVARCHAR(20) NOT NULL,
        RecipientId NVARCHAR(50) NULL,
        RecipientPhone NVARCHAR(20) NULL,
        RecipientEmail NVARCHAR(150) NULL,
        Title NVARCHAR(255) NOT NULL,
        Message NVARCHAR(MAX) NOT NULL,
        Type NVARCHAR(50) NOT NULL,
        RelatedId NVARCHAR(50) NULL,
        RelatedCode NVARCHAR(50) NULL,
        IsRead BIT NOT NULL,
        ChannelStatusJson NVARCHAR(MAX) NOT NULL,
        CreatedAt DATETIME2 NOT NULL,
        CONSTRAINT PK_PortalNotifications PRIMARY KEY (NotificationId)
    );
END;

IF OBJECT_ID(N'dbo.CustomerOrders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerOrders
    (
        OrderId INT IDENTITY(1,1) NOT NULL,
        OrderCode NVARCHAR(50) NOT NULL,
        CustomerId INT NULL,
        CustomerName NVARCHAR(150) NOT NULL,
        PhoneNumber NVARCHAR(20) NOT NULL,
        Email NVARCHAR(150) NULL,
        CompanyName NVARCHAR(200) NULL,
        TaxCode NVARCHAR(50) NULL,
        Address NVARCHAR(300) NOT NULL,
        Notes NVARCHAR(MAX) NULL,
        PaymentMethod NVARCHAR(50) NOT NULL,
        PaymentStatus NVARCHAR(50) NOT NULL,
        IsPaid BIT NOT NULL,
        PaidAt DATETIME2 NULL,
        Status NVARCHAR(50) NOT NULL,
        Subtotal DECIMAL(18,2) NOT NULL,
        ShippingFee DECIMAL(18,2) NOT NULL,
        Discount DECIMAL(18,2) NOT NULL,
        TotalAmount DECIMAL(18,2) NOT NULL,
        InternalNotes NVARCHAR(MAX) NULL,
        CreatedAt DATETIME2 NOT NULL,
        UpdatedAt DATETIME2 NOT NULL,
        CONSTRAINT PK_CustomerOrders PRIMARY KEY (OrderId)
    );
END;

IF OBJECT_ID(N'dbo.CustomerOrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CustomerOrderItems
    (
        OrderItemId INT IDENTITY(1,1) NOT NULL,
        OrderId INT NOT NULL,
        ProductId INT NULL,
        ProductCode NVARCHAR(50) NOT NULL,
        ProductName NVARCHAR(255) NOT NULL,
        ImageUrl NVARCHAR(500) NOT NULL,
        PackagingType NVARCHAR(150) NULL,
        Price DECIMAL(18,2) NOT NULL,
        Quantity DECIMAL(18,3) NOT NULL,
        Unit NVARCHAR(50) NOT NULL,
        LineTotal DECIMAL(18,2) NOT NULL,
        CONSTRAINT PK_CustomerOrderItems PRIMARY KEY (OrderItemId),
        CONSTRAINT FK_CustomerOrderItems_CustomerOrders_OrderId
            FOREIGN KEY (OrderId) REFERENCES dbo.CustomerOrders (OrderId)
            ON DELETE CASCADE
    );
END;

IF OBJECT_ID(N'dbo.CustomerAccounts', N'U') IS NOT NULL
   AND NOT EXISTS
       (SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.CustomerAccounts')
          AND name = N'IX_CustomerAccounts_Email')
    CREATE UNIQUE INDEX IX_CustomerAccounts_Email
        ON dbo.CustomerAccounts (Email);

IF OBJECT_ID(N'dbo.CustomerAccounts', N'U') IS NOT NULL
   AND NOT EXISTS
       (SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.CustomerAccounts')
          AND name = N'IX_CustomerAccounts_PhoneNumber')
    CREATE UNIQUE INDEX IX_CustomerAccounts_PhoneNumber
        ON dbo.CustomerAccounts (PhoneNumber);

IF OBJECT_ID(N'dbo.SalesStaffAccounts', N'U') IS NOT NULL
   AND NOT EXISTS
       (SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.SalesStaffAccounts')
          AND name = N'IX_SalesStaffAccounts_Email')
    CREATE UNIQUE INDEX IX_SalesStaffAccounts_Email
        ON dbo.SalesStaffAccounts (Email)
        WHERE Email IS NOT NULL;

IF OBJECT_ID(N'dbo.SalesStaffAccounts', N'U') IS NOT NULL
   AND NOT EXISTS
       (SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.SalesStaffAccounts')
          AND name = N'IX_SalesStaffAccounts_PhoneNumber')
    CREATE UNIQUE INDEX IX_SalesStaffAccounts_PhoneNumber
        ON dbo.SalesStaffAccounts (PhoneNumber);

IF OBJECT_ID(N'dbo.CustomerOrders', N'U') IS NOT NULL
   AND NOT EXISTS
       (SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.CustomerOrders')
          AND name = N'IX_CustomerOrders_OrderCode')
    CREATE UNIQUE INDEX IX_CustomerOrders_OrderCode
        ON dbo.CustomerOrders (OrderCode);

IF OBJECT_ID(N'dbo.CustomerOrderItems', N'U') IS NOT NULL
   AND NOT EXISTS
       (SELECT 1 FROM sys.indexes
        WHERE object_id = OBJECT_ID(N'dbo.CustomerOrderItems')
          AND name = N'IX_CustomerOrderItems_OrderId')
    CREATE INDEX IX_CustomerOrderItems_OrderId
        ON dbo.CustomerOrderItems (OrderId);
