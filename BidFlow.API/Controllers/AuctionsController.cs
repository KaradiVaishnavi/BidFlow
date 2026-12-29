using BidFlow.API.DTOs;
using BidFlow.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BidFlow.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuctionsController : ControllerBase
{
    private readonly AuctionService _auctionService;
    private readonly BidService _bidService;

    public AuctionsController(AuctionService auctionService,BidService bidService)
    {
        _auctionService = auctionService;
         _bidService = bidService;
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateAuction(
        CreateAuctionDto request)
    {
        // Extract seller ID from JWT
        var userId = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(userId, out int sellerId))
        {
            return Unauthorized();
        }

        // Create auction
        var auction = await _auctionService
            .CreateAuctionAsync(request, sellerId);

        return StatusCode(201, new
        {
            message = "Auction created successfully.",
            auction.Id,
            auction.Title,
            auction.StartingPrice,
            auction.CurrentPrice,
            auction.MinimumIncrement,
            auction.StartTime,
            auction.EndTime,
            auction.SellerId
        });
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public Task<IActionResult> Edit(int id, [FromQuery] int version, CreateAuctionDto request)
        => ChangeListing(id, version, request);

    [Authorize]
    [HttpPost("{id:int}/cancel")]
    public Task<IActionResult> Cancel(int id, [FromQuery] int version)
        => ChangeListing(id, version, null);

    private async Task<IActionResult> ChangeListing(int id, int version, CreateAuctionDto? changes)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var seller))
            return Unauthorized();
        var result = await _auctionService.ChangeListingAsync(id, seller, version, changes);
        return StatusCode(result.Code, new { id, message = result.Message });
    }

    [HttpGet]
public async Task<IActionResult> GetAllAuctions()
{
    var auctions = await _auctionService.GetAllAuctionsAsync();

    var currentTime = DateTime.UtcNow;

    var result = auctions.Select(a => new
    {
        a.Id,
        a.Version,
        a.Title,
        a.Description,
        a.ImageUrl,
        a.StartingPrice,
        a.CurrentPrice,
        a.MinimumIncrement,
        a.StartTime,
        a.EndTime,
        a.SellerId,

        Status = a.EndTime <= currentTime
            ? "Closed"
            : a.StartTime > currentTime
                ? "Upcoming"
                : "Live"
    });

    return Ok(result);
}
[HttpGet("{id:int}")]
public async Task<IActionResult> GetAuctionById(int id)
{
    var auction = await _auctionService.GetAuctionByIdAsync(id);

    if (auction == null)
    {
        return NotFound(new
        {
            message = "Auction not found."
        });
    }

    var currentTime = DateTime.UtcNow;

    return Ok(new
    {
        auction.Id,
        auction.Title,
        auction.Description,
        auction.ImageUrl,
        auction.StartingPrice,
        auction.CurrentPrice,
        auction.MinimumIncrement,
        auction.StartTime,
        auction.EndTime,
        auction.SellerId,

        auction.Version,
        auction.CancelledAt,
        CanManage = auction.CancelledAt == null && auction.FinalizedAt == null
            && auction.EndTime > currentTime && !await _auctionService.HasBidsAsync(id)
            && User.FindFirstValue(ClaimTypes.NameIdentifier) == auction.SellerId.ToString(),
        SellerName = auction.Seller.Name,
        auction.WinnerId,
        WinnerName = auction.Winner?.Name,
        auction.FinalizedAt,

        WinningAmount = auction.WinnerId.HasValue
        ? auction.CurrentPrice
        : (int?)null,
       MinimumNextBid = auction.CancelledAt == null && currentTime >= auction.StartTime
                 && currentTime < auction.EndTime
                 && auction.FinalizedAt == null
    ? (long)auction.CurrentPrice + auction.MinimumIncrement
    : (long?)null,

        Status = auction.CancelledAt.HasValue ? "Cancelled" : auction.EndTime <= currentTime
            ? "Closed"
            : auction.StartTime > currentTime
                ? "Upcoming"
                : "Live"
    });
}

[Authorize]
[HttpGet("my-auctions")]
public async Task<IActionResult> GetMyAuctions()
{
    var userId = User.FindFirstValue(
        ClaimTypes.NameIdentifier
    );

    if (!int.TryParse(userId, out int sellerId))
    {
        return Unauthorized();
    }

    var auctions = await _auctionService
        .GetMyAuctionsAsync(sellerId);
    var withBids = await _auctionService.GetBidListingIdsAsync(sellerId);

    var currentTime = DateTime.UtcNow;

    var result = auctions.Select(a => new
    {
        a.Id,
        a.Version,
        a.Title,
        a.Description,
        a.ImageUrl,
        a.StartingPrice,
        a.CurrentPrice,
        a.MinimumIncrement,
        a.StartTime,
        a.EndTime,
        a.SellerId,

        a.WinnerId,

        WinnerName = a.Winner?.Name,

        WinningAmount = a.WinnerId.HasValue
            ? a.CurrentPrice
            : (int?)null,

        a.FinalizedAt,
        a.CancelledAt,
        CanManage = !a.CancelledAt.HasValue && !a.FinalizedAt.HasValue
            && a.EndTime > currentTime && !withBids.Contains(a.Id),
        Status = a.CancelledAt.HasValue ? "Cancelled" : a.EndTime <= currentTime
            ? "Closed"
            : a.StartTime > currentTime
                ? "Upcoming"
                : "Live"
    });

    return Ok(result);
}

[Authorize]
[HttpPost("{id:int}/bids")]
public async Task<IActionResult> PlaceBid(
    int id,
    PlaceBidDto request)
{
    var userId = User.FindFirstValue(
        ClaimTypes.NameIdentifier
    );

    if (!int.TryParse(userId, out int bidderId))
    {
        return Unauthorized();
    }

    var result = await _bidService.PlaceBidAsync(
        id,
        bidderId,
        request
    );

    return result.Status switch
    {
        BidStatus.Success => StatusCode(201, new
        {
            message = result.Message,
            bidId = result.Bid!.Id,
            auctionId = result.Bid.AuctionId,
            amount = result.Bid.Amount,
            createdAt = result.Bid.CreatedAt
        }),

        BidStatus.AuctionNotFound =>
            NotFound(new { message = result.Message }),

        BidStatus.AuctionNotStarted =>
            BadRequest(new { message = result.Message }),

        BidStatus.AuctionClosed =>
            BadRequest(new { message = result.Message }),

        BidStatus.SellerCannotBid =>
            StatusCode(403, new { message = result.Message }),

        BidStatus.InvalidAmount =>
            BadRequest(new { message = result.Message }),

        BidStatus.ConcurrencyConflict =>
            Conflict(new { message = result.Message }),

        _ => StatusCode(500, new
        {
            message = "Unexpected error occurred."
        })
    };
}
[HttpGet("{id:int}/bids")]
public async Task<IActionResult> GetBidHistory(int id)
{
    var bids = await _bidService.GetBidHistoryAsync(id);

    var result = bids.Select(b => new
    {
        b.Id,
        b.UserId,
        b.Amount,
        b.CreatedAt,
        BidderName = b.User.Name
    });

    return Ok(result);
}
}