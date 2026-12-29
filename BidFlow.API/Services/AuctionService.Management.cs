using BidFlow.API.DTOs;
using BidFlow.API.Hubs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace BidFlow.API.Services;

public partial class AuctionService
{
    

    public Task<bool> HasBidsAsync(int id) =>
        _context.Bids.AnyAsync(b => b.AuctionId == id);

    public async Task<HashSet<int>> GetBidListingIdsAsync(int sellerId) =>
        (await _context.Auctions.Where(a => a.SellerId == sellerId && a.Bids.Any())
            .Select(a => a.Id).ToListAsync()).ToHashSet();

    public async Task<(int Code, string Message)> ChangeListingAsync(
        int id, int sellerId, int version, CreateAuctionDto? changes)
    {
        var listing = await _context.Auctions.SingleOrDefaultAsync(a => a.Id == id);
        if (listing == null) return (404, "Auction not found.");
        if (listing.SellerId != sellerId) return (403, "Only the seller can change this auction.");
        if (listing.CancelledAt.HasValue) return (409, "Auction already cancelled.");
        var deadline = listing.EndTime;
        if (listing.FinalizedAt.HasValue || deadline <= DateTime.UtcNow)
            return (409, "This auction has ended.");
        if (await HasBidsAsync(id)) return (409, "A bid has been received. This listing is locked.");
        if (version != listing.Version) return (409, "Listing changed. Reload before trying again.");

        if (changes == null)
        {
            listing.CancelledAt = DateTime.UtcNow;
        }
        else
        {
            if (string.IsNullOrWhiteSpace(changes.Title) || changes.Title.Length > 150 ||
                string.IsNullOrWhiteSpace(changes.Description) || changes.Description.Length > 1000 ||
                changes.StartingPrice is < 1 or > 100000000 ||
                changes.MinimumIncrement is < 1 or > 1000000 ||
                changes.DurationInMinutes is < 1 or > 10080)
                return (400, "Review the listing fields and duration.");
            if (!Uri.TryCreate(changes.ImageUrl, UriKind.Absolute, out var image) ||
                (image.Scheme != Uri.UriSchemeHttps && image.Scheme != Uri.UriSchemeHttp))
                return (400, "Please select a product image.");

            var end = listing.StartTime.AddMinutes(changes.DurationInMinutes);
            if (end <= DateTime.UtcNow)
                return (400, "Pick a longer duration. It runs from the original start time.");
            listing.Title = changes.Title.Trim();
            listing.Description = changes.Description.Trim();
            listing.ImageUrl = image.AbsoluteUri;
            listing.CurrentPrice = listing.StartingPrice = changes.StartingPrice;
            listing.MinimumIncrement = changes.MinimumIncrement;
            listing.EndTime = end;
        }

        // The first bid and the closing worker also update this concurrency token.
        listing.Version++;
        try
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();
            await _context.SaveChangesAsync();
            var now = DateTime.UtcNow;
            if (now >= deadline || now >= listing.EndTime)
            {
                await transaction.RollbackAsync();
                _context.ChangeTracker.Clear();
                return (409, "The deadline passed while saving. Refresh the auction.");
            }
            await transaction.CommitAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            _context.ChangeTracker.Clear();
            return (409, "A bid or another update arrived. Refresh the auction.");
        }

        try
        {
            await _hub.Clients.Group($"auction-{id}").SendAsync("ListingChanged",
                new { AuctionId = id, listing.Version, listing.CancelledAt });
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Listing {Id} saved but notification failed", id);
        }
        return (200, changes == null ? "Auction cancelled." : "Changes saved.");
    }
}
