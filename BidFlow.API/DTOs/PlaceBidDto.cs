using System.ComponentModel.DataAnnotations;

namespace BidFlow.API.DTOs;

public class PlaceBidDto
{
    [Range(1, int.MaxValue,
        ErrorMessage = "Bid amount must be greater than zero.")]
    public int Amount { get; set; }
}