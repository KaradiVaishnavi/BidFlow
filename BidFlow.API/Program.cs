using BidFlow.API.Data;
using BidFlow.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using BidFlow.API.Services;
using BidFlow.API.Hubs;

var builder = WebApplication.CreateBuilder(args);

// Register controllers
builder.Services.AddControllers();

// Register OpenAPI
builder.Services.AddOpenApi();

// Register database context
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// Register password hashing service
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
// Register JWT token service
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<AuctionService>();
builder.Services.AddScoped<BidService>();
builder.Services.AddHostedService<AuctionClosingService>();
// Read JWT configuration
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT Key is missing.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("JWT Issuer is missing.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("JWT Audience is missing.");

// Register JWT authentication
builder.Services.AddAuthentication(
    JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,

                ValidIssuer = jwtIssuer,
                ValidAudience = jwtAudience,

                IssuerSigningKey = new SymmetricSecurityKey(
                    Convert.FromBase64String(jwtKey)
                ),

                ValidAlgorithms = new[]
                {
                    SecurityAlgorithms.HmacSha256
                },

                ClockSkew = TimeSpan.Zero
            };

        // Read JWT from HttpOnly cookie
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var authorizationHeader =
                    context.Request.Headers.Authorization.ToString();

                if (string.IsNullOrWhiteSpace(authorizationHeader))
                {
                    var token = context.Request
                        .Cookies["BidFlowToken"];

                    if (!string.IsNullOrWhiteSpace(token))
                    {
                        context.Token = token;
                    }
                }

                return Task.CompletedTask;
            }
        };
    });

// Register authorization
builder.Services.AddAuthorization();
// Register SignalR
builder.Services.AddSignalR();

// Configure CORS for React frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});
var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseRouting();

app.UseCors("AllowReactApp");
// CSRF protection for state-changing API requests
app.Use(async (context, next) =>
{
    var request = context.Request;

    var isStateChangingRequest =
        HttpMethods.IsPost(request.Method) ||
        HttpMethods.IsPut(request.Method) ||
        HttpMethods.IsPatch(request.Method) ||
        HttpMethods.IsDelete(request.Method);

    if (request.Path.StartsWithSegments("/api") &&
        isStateChangingRequest)
    {
        var origin = request.Headers.Origin.ToString();

        var hasCookie = request.Cookies
            .ContainsKey("BidFlowToken");

        if ((!string.IsNullOrEmpty(origin) || hasCookie) &&
            !string.Equals(
                origin,
                "http://localhost:5173",
                StringComparison.OrdinalIgnoreCase))
        {
            context.Response.StatusCode =
                StatusCodes.Status403Forbidden;

            await context.Response.WriteAsJsonAsync(new
            {
                message = "Invalid request origin."
            });

            return;
        }
    }

    await next();
});
// Authentication must execute before authorization
app.UseAuthentication();

app.UseAuthorization();

app.MapControllers();
app.MapHub<AuctionHub>("/auctionHub");

app.Run();