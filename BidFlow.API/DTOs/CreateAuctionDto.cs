using System.ComponentModel.DataAnnotations;

namespace BidFlow.API.DTOs;

public class CreateAuctionDto
{
    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(1000)]
    public string Description { get; set; } = string.Empty;

    [Url]
    public string? ImageUrl { get; set; }

    [Range(1, 100000000)]
    public int StartingPrice { get; set; }

    [Range(1, 1000000)]
    public int MinimumIncrement { get; set; }

    [Range(1, 10080)]
    public int DurationInMinutes { get; set; }
}