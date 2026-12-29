using BidFlow.API.Data;
using BidFlow.API.DTOs;
using BidFlow.API.Models;
using BidFlow.API.Hubs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace BidFlow.API.Services;

public partial class AuctionService
{
    private readonly ApplicationDbContext _context;
    private readonly IHubContext<AuctionHub> _hub;
    private readonly ILogger<AuctionService> _logger;

    public AuctionService(
        ApplicationDbContext context,
        IHubContext<AuctionHub> hub,
        ILogger<AuctionService> logger)
    {
        _context = context;
        _hub = hub;
        _logger = logger;
    }

    public async Task<Auction> CreateAuctionAsync(
        CreateAuctionDto request,
        int sellerId)
    {
        var startTime = DateTime.UtcNow;

        var auction = new Auction
        {
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            ImageUrl = request.ImageUrl?.Trim() ?? string.Empty,

            StartingPrice = request.StartingPrice,
            CurrentPrice = request.StartingPrice,

            MinimumIncrement = request.MinimumIncrement,

            StartTime = startTime,
            EndTime = startTime.AddMinutes(request.DurationInMinutes),

            SellerId = sellerId,

            Version = 1
        };

        _context.Auctions.Add(auction);

        await _context.SaveChangesAsync();

        return auction;
    }

    public async Task<List<Auction>> GetAllAuctionsAsync()
{
    return await _context.Auctions
        .AsNoTracking()
        .Where(a => a.CancelledAt == null)
        .OrderByDescending(a => a.StartTime)
        .ToListAsync();
}

public async Task<Auction?> GetAuctionByIdAsync(int id)
{
    return await _context.Auctions
        .AsNoTracking()
        .Include(a => a.Seller)
        .Include(a => a.Winner)
        .FirstOrDefaultAsync(a => a.Id == id);
}
public async Task<List<Auction>> GetMyAuctionsAsync(int sellerId)
{
    return await _context.Auctions
        .AsNoTracking()
        .Include(a => a.Winner)
        .Where(a => a.SellerId == sellerId)
        .OrderByDescending(a => a.StartTime)
        .ToListAsync();
}
}