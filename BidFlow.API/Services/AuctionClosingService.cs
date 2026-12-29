using BidFlow.API.Data;
using BidFlow.API.Hubs;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace BidFlow.API.Services;

public class AuctionClosingService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IHubContext<AuctionHub> _hubContext;
    private readonly ILogger<AuctionClosingService> _logger;

    public AuctionClosingService(
        IServiceScopeFactory scopeFactory,
        IHubContext<AuctionHub> hubContext,
        ILogger<AuctionClosingService> logger)
    {
        _scopeFactory = scopeFactory;
        _hubContext = hubContext;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CloseExpiredAuctionsAsync(stoppingToken);
            }
            catch (OperationCanceledException)
                when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    ex,
                    "Error while closing expired auctions."
                );
            }

            await Task.Delay(
                TimeSpan.FromSeconds(10),
                stoppingToken
            );
        }
    }

    private async Task CloseExpiredAuctionsAsync(
        CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();

        var context = scope.ServiceProvider
            .GetRequiredService<ApplicationDbContext>();

        var currentTime = DateTime.UtcNow;

        // Fetch expired auctions awaiting finalization
        var expiredAuctions = await context.Auctions
            .Where(a => a.EndTime <= currentTime
                     && a.CancelledAt == null && a.FinalizedAt == null)
            .ToListAsync(cancellationToken);

        foreach (var auction in expiredAuctions)
        {
            // Find highest bidder
            var highestBid = await context.Bids
                .AsNoTracking()
                .Where(b => b.AuctionId == auction.Id)
                .OrderByDescending(b => b.Amount)
                .ThenBy(b => b.Id)
                .Select(b => new
                {
                    b.UserId,
                    b.Amount,
                    WinnerName = b.User.Name
                })
                .FirstOrDefaultAsync(cancellationToken);

            // Finalize auction
            auction.WinnerId = highestBid?.UserId;
            auction.FinalizedAt = DateTime.UtcNow;
            auction.Version++;

            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                context.Entry(auction).State = EntityState.Detached;

                _logger.LogWarning(
                    "Concurrency conflict while closing auction {AuctionId}",
                    auction.Id
                );

                continue;
            }

            _logger.LogInformation(
                "Auction {AuctionId} finalized. Winner ID: {WinnerId}",
                auction.Id,
                auction.WinnerId
            );

            // Notify connected participants
            try
            {
                await _hubContext.Clients
                    .Group($"auction-{auction.Id}")
                    .SendAsync("AuctionClosed", new
                    {
                        AuctionId = auction.Id,
                        WinnerId = auction.WinnerId,
                        WinnerName = highestBid?.WinnerName,
                        WinningAmount = highestBid?.Amount,
                        FinalizedAt = auction.FinalizedAt,
                        Version = auction.Version
                    }, cancellationToken);
            }
            catch (Exception ex)
                when (!cancellationToken.IsCancellationRequested)
            {
                _logger.LogError(
                    ex,
                    "Failed to broadcast closure for auction {AuctionId}",
                    auction.Id
                );
            }
        }
    }
}