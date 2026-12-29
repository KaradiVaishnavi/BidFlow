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

    [HttpGet]
public async Task<IActionResult> GetAllAuctions()
{
    var auctions = await _auctionService.GetAllAuctionsAsync();

    var currentTime = DateTime.UtcNow;

    var result = auctions.Select(a => new
    {
        a.Id,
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

        SellerName = auction.Seller.Name,
        auction.WinnerId,
        WinnerName = auction.Winner?.Name,
        auction.FinalizedAt,

        WinningAmount = auction.WinnerId.HasValue
        ? auction.CurrentPrice
        : (int?)null,
       MinimumNextBid = currentTime >= auction.StartTime
                 && currentTime < auction.EndTime
                 && auction.FinalizedAt == null
    ? (long)auction.CurrentPrice + auction.MinimumIncrement
    : (long?)null,

        Status = auction.EndTime <= currentTime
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

    var currentTime = DateTime.UtcNow;

    var result = auctions.Select(a => new
    {
        a.Id,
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

        Status = a.EndTime <= currentTime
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