using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BidFlow.API.Migrations
{
    /// <inheritdoc />
    public partial class AddAuctionCancellation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "CancelledAt",
                table: "Auctions",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CancelledAt",
                table: "Auctions");
        }
    }
}
