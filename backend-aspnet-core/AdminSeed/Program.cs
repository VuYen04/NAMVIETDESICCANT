
using Microsoft.EntityFrameworkCore;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Models;
using NamVietDesiccant.API.Services;
using System.Net.Mail;

Console.OutputEncoding = System.Text.Encoding.UTF8;

Console.WriteLine("==================================");
Console.WriteLine(" NAM VIET - ADMIN ACCOUNT SETUP");
Console.WriteLine("==================================");

var connectionString =
    Environment.GetEnvironmentVariable(
        "ConnectionStrings__NamVietDesiccantConnection");

if (string.IsNullOrWhiteSpace(connectionString))
{
    Console.WriteLine("ERROR: Chua cau hinh SQL connection string.");
    return;
}

Console.Write("Email Admin: ");
var email = Console.ReadLine()?.Trim().ToLowerInvariant();

if (string.IsNullOrWhiteSpace(email) || email.Length > 150)
{
    Console.WriteLine("Email khong hop le.");
    return;
}

try
{
    _ = new MailAddress(email);
}
catch
{
    Console.WriteLine("Email khong dung dinh dang.");
    return;
}

Console.Write("Ho va ten: ");
var fullName = Console.ReadLine()?.Trim();

if (string.IsNullOrWhiteSpace(fullName) || fullName.Length > 150)
{
    Console.WriteLine("Ho ten khong hop le.");
    return;
}

Console.Write("Mat khau Admin (toi thieu 8 ky tu): ");
var password = ReadHiddenPassword();
Console.WriteLine();

if (password.Length < 8)
{
    Console.WriteLine("Mat khau phai co it nhat 8 ky tu.");
    return;
}

Console.Write("Nhap lai mat khau: ");
var confirmPassword = ReadHiddenPassword();
Console.WriteLine();

if (password != confirmPassword)
{
    Console.WriteLine("Mat khau nhap lai khong khop.");
    return;
}

var options = new DbContextOptionsBuilder<NamVietDbContext>()
    .UseSqlServer(connectionString)
    .Options;

using var db = new NamVietDbContext(options);

var existingUser = await db.AdminUsers
    .AnyAsync(u => u.Email == email);

if (existingUser)
{
    Console.WriteLine("Email nay da ton tai. Khong tao tai khoan.");
    return;
}

var adminRole = await db.Roles
    .SingleOrDefaultAsync(r => r.RoleCode == "ADMIN");

if (adminRole == null)
{
    Console.WriteLine("Khong tim thay role ADMIN.");
    return;
}

var passwordService = new PasswordService();
var (passwordHash, salt) =
    passwordService.HashPassword(password);

var admin = new AdminUser
{
    RoleId = adminRole.RoleId,
    Email = email,
    PasswordHash = passwordHash,
    Salt = salt,
    FullName = fullName,
    IsActive = true,
    CreatedAt = DateTime.UtcNow,
    UpdatedAt = DateTime.UtcNow
};

db.AdminUsers.Add(admin);
await db.SaveChangesAsync();

Console.WriteLine();
Console.WriteLine("TAO TAI KHOAN ADMIN THANH CONG!");
Console.WriteLine($"User ID: {admin.UserId}");
Console.WriteLine($"Email: {admin.Email}");
Console.WriteLine($"Ho ten: {admin.FullName}");
Console.WriteLine($"Role: {adminRole.RoleCode}");
Console.WriteLine("Mat khau khong duoc hien thi hoac luu dang van ban.");

static string ReadHiddenPassword()
{
    var password = new System.Text.StringBuilder();

    while (true)
    {
        var key = Console.ReadKey(intercept: true);

        if (key.Key == ConsoleKey.Enter)
            break;

        if (key.Key == ConsoleKey.Backspace)
        {
            if (password.Length > 0)
                password.Length--;

            continue;
        }

        if (!char.IsControl(key.KeyChar))
            password.Append(key.KeyChar);
    }

    return password.ToString();
}
