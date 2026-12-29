using BidFlow.API.Data;
using BidFlow.API.DTOs;
using BidFlow.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using BidFlow.API.Services;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace BidFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{private readonly ApplicationDbContext _context;
private readonly IPasswordHasher<User> _passwordHasher;
private readonly TokenService _tokenService;

    public AuthController(
        ApplicationDbContext context,
        IPasswordHasher<User> passwordHasher,
        TokenService tokenService)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto request)

    {
        var email = request.Email.Trim().ToLowerInvariant();

        // Check whether the email already exists
        bool userExists = await _context.Users
            .AnyAsync(u => u.Email == email);

        if (userExists)
        {
            return Conflict(new
            {
                message = "Email is already registered."
            });
        }

        // Create user
        var user = new User
        {
            Name = request.Name.Trim(),
            Email = email
        };

        // Hash password
        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            request.Password
        );

        // Save user to database
        _context.Users.Add(user);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is SqliteException
                { SqliteExtendedErrorCode: 2067 })
        {
            return Conflict(new
            {
                message = "Email is already registered."
            });
        }

        return StatusCode(201, new
        {
            message = "User registered successfully.",
            userId = user.Id,
            name = user.Name,
            email = user.Email
        });
    }

    [HttpPost("login")]
public async Task<IActionResult> Login(LoginDto request)
{
    var email = request.Email.Trim().ToLowerInvariant();

    // Find user by email
    var user = await _context.Users
        .FirstOrDefaultAsync(u => u.Email == email);

    if (user == null)
    {
        return Unauthorized(new
        {
            message = "Invalid email or password."
        });
    }

    // Verify password
    var result = _passwordHasher.VerifyHashedPassword(
        user,
        user.PasswordHash,
        request.Password
    );

    if (result == PasswordVerificationResult.Failed)
    {
        return Unauthorized(new
        {
            message = "Invalid email or password."
        });
    }

    // Upgrade password hash if required
    if (result == PasswordVerificationResult.SuccessRehashNeeded)
    {
        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            request.Password
        );

        await _context.SaveChangesAsync();
    }

    // Generate JWT token
    var token = _tokenService.GenerateToken(user);
    // Store JWT in an HttpOnly cookie
var cookieOptions = new CookieOptions
{
    HttpOnly = true,
    Secure = true,
    SameSite = SameSiteMode.Strict,
    Expires = DateTimeOffset.UtcNow.AddMinutes(60),
    Path = "/",
    IsEssential = true
};

Response.Cookies.Append(
    "BidFlowToken",
    token,
    cookieOptions
);
    return Ok(new
{
    message = "Login successful.",
    userId = user.Id,
    name = user.Name,
    email = user.Email
});
}
[Authorize]
[HttpGet("me")]
public IActionResult GetCurrentUser()
{
    var userId = User.FindFirstValue(
        ClaimTypes.NameIdentifier
    );

    var name = User.FindFirstValue(ClaimTypes.Name);

    var email = User.FindFirstValue(ClaimTypes.Email);

    if (!int.TryParse(userId, out int id))
    {
        return Unauthorized();
    }

    return Ok(new
    {
        userId = id,
        name,
        email
    });
}

[HttpPost("logout")]
public IActionResult Logout()
{
    Response.Cookies.Delete("BidFlowToken", new CookieOptions
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = "/"
    });

    return Ok(new
    {
        message = "Logged out successfully."
    });
}
}