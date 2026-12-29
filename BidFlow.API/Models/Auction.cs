using System.ComponentModel.DataAnnotations;

namespace BidFlow.API.Models;

public class Auction
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string ImageUrl { get; set; } = string.Empty;

    public int StartingPrice { get; set; }

    public int CurrentPrice { get; set; }

    public int MinimumIncrement { get; set; }

    public DateTime StartTime { get; set; }

    public DateTime EndTime { get; set; }

    public int SellerId { get; set; }

    public User Seller { get; set; } = null!;

    [ConcurrencyCheck]
    public int Version { get; set; } = 1;
    public DateTime? CancelledAt { get; set; }
    public int? WinnerId { get; set; }

public User? Winner { get; set; }

public DateTime? FinalizedAt { get; set; }
    public ICollection<Bid> Bids { get; set; }
        = new List<Bid>();
}