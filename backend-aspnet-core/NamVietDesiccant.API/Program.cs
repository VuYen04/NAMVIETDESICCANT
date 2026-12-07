
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using NamVietDesiccant.API.Data;
using NamVietDesiccant.API.Services;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

// Controllers
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Password service
builder.Services.AddScoped<PasswordService>();
builder.Services.AddScoped<JwtTokenService>();

// JWT configuration
var jwtKey = builder.Configuration["Jwt:Key"];
var jwtIssuer = builder.Configuration["Jwt:Issuer"];
var jwtAudience = builder.Configuration["Jwt:Audience"];

if (string.IsNullOrWhiteSpace(jwtKey) ||
    Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException(
        "JWT Signing Key is missing or too short. " +
        "Configure environment variable Jwt__Key with at least 32 bytes."
    );
}

if (string.IsNullOrWhiteSpace(jwtIssuer) ||
    string.IsNullOrWhiteSpace(jwtAudience))
{
    throw new InvalidOperationException(
        "JWT Issuer or Audience is not configured."
    );
}

var signingKey = new SymmetricSecurityKey(
    Encoding.UTF8.GetBytes(jwtKey)
);

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme =
            JwtBearerDefaults.AuthenticationScheme;

        options.DefaultChallengeScheme =
            JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
{
    // Giữ nguyên tên claim từ JWT, không tự động ánh xạ
    options.MapInboundClaims = false;

    options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,

            ValidateAudience = true,
            ValidAudience = jwtAudience,

            ValidateIssuerSigningKey = true,
            IssuerSigningKey = signingKey,

            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),

            RoleClaimType = "role"
        };
    });

// Swagger + JWT
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Nam Viet Desiccant Web API",
        Version = "v1",
        Description = "Hệ thống REST API cho website Hạt Hút Ẩm Nam Việt"
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Nhập JWT Access Token. Không cần thêm chữ Bearer."
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
{
    {
        new OpenApiSecurityScheme
        {
            Reference = new OpenApiReference
            {
                Type = ReferenceType.SecurityScheme,
                Id = "Bearer"
            }
        },
        Array.Empty<string>()
    }
});
});

// SQL Server connection
var connectionString = builder.Configuration
    .GetConnectionString("NamVietDesiccantConnection");

if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException(
        "ConnectionStrings:NamVietDesiccantConnection is not configured."
    );
}

builder.Services.AddDbContext<NamVietDbContext>(options =>
    options.UseSqlServer(connectionString));

// CORS - allow local frontend, production domain, and Cloudflare Workers preview (*.workers.dev)
var configuredCorsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
var defaultCorsOrigins = new[]
{
    "http://localhost:3000",
    "http://localhost:5173",
    "https://namvietdesiccant.vn",
    "https://www.namvietdesiccant.vn"
};
var allowedCorsOrigins = defaultCorsOrigins
    .Concat(configuredCorsOrigins)
    .Where(o => !string.IsNullOrWhiteSpace(o))
    .Select(o => o.Trim().TrimEnd('/'))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy
            .SetIsOriginAllowed(origin =>
            {
                if (string.IsNullOrWhiteSpace(origin)) return false;
                if (allowedCorsOrigins.Contains(origin, StringComparer.OrdinalIgnoreCase)) return true;

                // Allow Cloudflare Workers preview domains (*.workers.dev)
                if (Uri.TryCreate(origin, UriKind.Absolute, out var uri))
                {
                    var host = uri.Host;
                    if (host.EndsWith(".workers.dev", StringComparison.OrdinalIgnoreCase) ||
                        host.Equals("workers.dev", StringComparison.OrdinalIgnoreCase))
                    {
                        return true;
                    }
                }

                // Keep backward compatibility in Development
                return builder.Environment.IsDevelopment();
            })
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});

// Rate Limiting cho khách gửi tin nhắn liên hệ
builder.Services.AddRateLimiter(options =>
{
    options.AddPolicy("ContactMessages", context =>
    {
        var ipAddress = context.Connection.RemoteIpAddress?.ToString()
                        ?? "unknown";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ipAddress,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            });
    });

    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.StatusCode = 429;

        await context.HttpContext.Response.WriteAsJsonAsync(
            new
            {
                success = false,
                message = "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau."
            },
            cancellationToken
        );
    };
});

var app = builder.Build();

// HTTP pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint(
            "/swagger/v1/swagger.json",
            "Nam Viet Desiccant API v1"
        );

        c.RoutePrefix = "swagger";
    });
}

app.UseRouting();

app.UseCors("AllowFrontend");

app.UseRateLimiter();

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
