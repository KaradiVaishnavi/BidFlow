using BidFlow.API.Models;
using Microsoft.EntityFrameworkCore;

namespace BidFlow.API.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<Auction> Auctions => Set<Auction>();

    public DbSet<Bid> Bids => Set<Bid>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        // Configure UTC DateTime conversions

modelBuilder.Entity<Auction>()
    .Property(a => a.StartTime)
    .HasConversion(
        value => value,
        value => DateTime.SpecifyKind(
            value,
            DateTimeKind.Utc
        )
    );

modelBuilder.Entity<Auction>()
    .Property(a => a.EndTime)
    .HasConversion(
        value => value,
        value => DateTime.SpecifyKind(
            value,
            DateTimeKind.Utc
        )
    );

modelBuilder.Entity<Auction>()
    .Property(a => a.FinalizedAt)
    .HasConversion(
        value => value,
        value => value.HasValue
            ? DateTime.SpecifyKind(
                value.Value,
                DateTimeKind.Utc
            )
            : (DateTime?)null
    );

modelBuilder.Entity<Bid>()
    .Property(b => b.CreatedAt)
    .HasConversion(
        value => value,
        value => DateTime.SpecifyKind(
            value,
            DateTimeKind.Utc
        )
    );
        modelBuilder.Entity<Auction>()
            .Property(a => a.CancelledAt)
            .HasConversion(value => value, value => value.HasValue
                ? DateTime.SpecifyKind(value.Value, DateTimeKind.Utc)
                : (DateTime?)null);

        // Unique email constraint
        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        // One user can create multiple auctions
        modelBuilder.Entity<Auction>()
            .HasOne(a => a.Seller)
            .WithMany(u => u.Auctions)
            .HasForeignKey(a => a.SellerId)
            .OnDelete(DeleteBehavior.Restrict);

        // One user can win multiple auctions
        modelBuilder.Entity<Auction>()
            .HasOne(a => a.Winner)
            .WithMany()
            .HasForeignKey(a => a.WinnerId)
            .OnDelete(DeleteBehavior.Restrict);

        // One auction can have multiple bids
        modelBuilder.Entity<Bid>()
            .HasOne(b => b.Auction)
            .WithMany(a => a.Bids)
            .HasForeignKey(b => b.AuctionId)
            .OnDelete(DeleteBehavior.Restrict);

        // One user can place multiple bids
        modelBuilder.Entity<Bid>()
            .HasOne(b => b.User)
            .WithMany(u => u.Bids)
            .HasForeignKey(b => b.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        // Index for retrieving auction bid history
        modelBuilder.Entity<Bid>()
            .HasIndex(b => new { b.AuctionId, b.CreatedAt });
    }
}