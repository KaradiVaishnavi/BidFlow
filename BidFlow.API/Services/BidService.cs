using BidFlow.API.Data;
using BidFlow.API.DTOs;
using BidFlow.API.Models;
using Microsoft.EntityFrameworkCore;
using BidFlow.API.Hubs;
using Microsoft.AspNetCore.SignalR;
namespace BidFlow.API.Services;

public enum BidStatus
{
    Success,
    AuctionNotFound,
    AuctionNotStarted,
    AuctionClosed,
    SellerCannotBid,
    InvalidAmount,
    ConcurrencyConflict
}

public class BidService
{
    private readonly ApplicationDbContext _context;
    private readonly IHubContext<AuctionHub> _hubContext;
    private readonly ILogger<BidService> _logger;
    public BidService(
    ApplicationDbContext context,
    IHubContext<AuctionHub> hubContext,
    ILogger<BidService> logger)
{
    _context = context;
    _hubContext = hubContext;
    _logger = logger;
}

    public async Task<(BidStatus Status, string Message, Bid? Bid)>
        PlaceBidAsync(int auctionId, int userId, PlaceBidDto request)
    {
        // Step 1: Fetch auction
        var auction = await _context.Auctions
            .FirstOrDefaultAsync(a => a.Id == auctionId);

        if (auction == null)
        {
            return (BidStatus.AuctionNotFound,
                "Auction not found.", null);
        }

        var currentTime = DateTime.UtcNow;

        if (auction.CancelledAt.HasValue)
            return (BidStatus.AuctionClosed, "The seller cancelled this auction.", null);
        if (auction.FinalizedAt.HasValue)
            return (BidStatus.AuctionClosed, "Auction has already ended.", null);

        // Step 2: Check auction start time
        if (currentTime < auction.StartTime)
        {
            return (BidStatus.AuctionNotStarted,
                "Auction has not started yet.", null);
        }

        // Step 3: Check auction expiration
        if (currentTime >= auction.EndTime)
        {
            return (BidStatus.AuctionClosed,
                "Auction has already ended.", null);
        }

        // Step 4: Prevent seller from bidding
        if (auction.SellerId == userId)
        {
            return (BidStatus.SellerCannotBid,
                "You cannot bid on your own auction.", null);
        }

        // Step 5: Validate minimum bid amount
        var minimumBid = (long)auction.CurrentPrice
                         + auction.MinimumIncrement;

        if (request.Amount < minimumBid)
        {
            return (BidStatus.InvalidAmount,
                $"Minimum bid amount is ₹{minimumBid}.", null);
        }

        // Step 6: Create bid
        var bid = new Bid
        {
            AuctionId = auctionId,
            UserId = userId,
            Amount = request.Amount,
            CreatedAt = currentTime
        };

        // Step 7: Update auction price
        auction.CurrentPrice = request.Amount;

        // Step 8: Increment concurrency version
        auction.Version++;

        _context.Bids.Add(bid);

      // Step 9: Save changes within an explicit transaction
try
{
    await using var transaction =
        await _context.Database.BeginTransactionAsync();

    await _context.SaveChangesAsync();

    // Revalidate deadline before committing
    if (DateTime.UtcNow >= auction.EndTime)
    {
        await transaction.RollbackAsync();

        _context.ChangeTracker.Clear();

        return (
            BidStatus.AuctionClosed,
            "Auction ended before the bid could be accepted.",
            null
        );
    }

    await transaction.CommitAsync();
}
catch (DbUpdateConcurrencyException)
{
    _context.ChangeTracker.Clear();

    return (
        BidStatus.ConcurrencyConflict,
        "The listing or bid changed. Refresh and review it before bidding.",
        null
    );
}

// Step 10: Broadcast successful bid
try
{
    await _hubContext.Clients
        .Group($"auction-{auctionId}")
        .SendAsync("BidPlaced", new
        {
            AuctionId = auctionId,
            BidId = bid.Id,
            UserId = userId,
            Amount = bid.Amount,
            CurrentPrice = auction.CurrentPrice,

            MinimumNextBid = (long)auction.CurrentPrice
                             + auction.MinimumIncrement,

            CreatedAt = bid.CreatedAt,
            Version = auction.Version
        });
}
catch (Exception ex)
{
    _logger.LogError(
        ex,
        "Failed to broadcast bid {BidId} for auction {AuctionId}",
        bid.Id,
        auctionId
    );
}

return (BidStatus.Success,
    "Bid placed successfully.", bid);
    }

    public async Task<List<Bid>> GetBidHistoryAsync(int auctionId)
{
    return await _context.Bids
        .AsNoTracking()
        .Where(b => b.AuctionId == auctionId)
        .Include(b => b.User)
        .OrderByDescending(b => b.CreatedAt)
        .ToListAsync();
}
}