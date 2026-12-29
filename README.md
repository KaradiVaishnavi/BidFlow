# BidFlow

**A real-time auction marketplace built with React, TypeScript and ASP.NET Core.**

Two bidders can submit the same offer before either sees the other's update. BidFlow uses an auction version number to decide which write succeeds, then broadcasts the committed price to everyone watching that auction.

[Run locally](#run-locally) · [Try a live auction](#try-a-live-auction) · [Architecture](#architecture) · [API](#api)

## 🎬 Project Demo

https://github.com/user-attachments/assets/205ff4c4-3cd2-46a6-99e8-89ca35fbe261

[Watch the full demo (1 min 43 sec)](https://github.com/user-attachments/assets/205ff4c4-3cd2-46a6-99e8-89ca35fbe261)

The seller walkthrough shows how to publish and manage a listing. **Skip to 0:52** to see Rohan and Priya bid on an iPhone in separate browser sessions. Both screens update as the price changes and show the winner when the auction closes.

## What you can do

| As a bidder | As a seller |
| --- | --- |
| Search auctions and filter by status | Publish a listing with a title, description and local product photo |
| See the minimum bid, history and current leader | Choose a starting price, bid increment and duration |
| Receive price changes and outbid notifications | Edit or cancel a listing before its first bid and deadline |
| Check the winner after closing | Review live, closed and cancelled listings in My Auctions |

<details>
<summary>See the bidding screen and seller dashboard</summary>

![Auction details after placing a bid](docs/bid.png)

![Seller dashboard with live listing counts and completed auction results](docs/seller.png)

</details>

## Architecture

```mermaid
flowchart TD
    UI["React + TypeScript"] -->|HTTP requests| API["ASP.NET Core controllers"]
    API -->|Validate user and auction rules| S["Auction and bid services"]
    S -->|Read and commit| DB["EF Core + SQLite"]
    Worker["Auction closing service"] -->|Finalize expired auctions| DB
    S -->|After commit| Hub["SignalR auction groups"]
    Worker -->|After finalization| Hub
    Hub -->|Notify subscribed clients| UI
```

### How competing bids are handled

1. The API checks the deadline, seller identity and minimum bid. The minimum is the current price plus the listing's increment.
2. The service inserts the bid and updates the price and version in one transaction. EF Core checks the original version on update.
3. A competing write against the same version produces a conflict. The losing transaction rolls back. An offer that reaches the API after the price has already changed may instead fail the minimum-bid check.
4. The service checks the deadline again before committing. After commit it sends `BidPlaced` to the auction group. Clients refresh bid history and resync after reconnecting.

**Local concurrency test** — Two buyers offered ₹12,000 on the same listing. One request returned `201 Created` and the other returned `409 Conflict`.

### Auction rules

- Sellers cannot bid on their own listings. Editing and cancellation require ownership, an unexpired listing, no bids and the current version.
- An edit preserves the original start time. Changing the duration recalculates the deadline from that start.
- Cancellation retains the record in My Auctions, removes it from Explore and disables bidding.
- The API rejects late bids even while the closing worker is pending. The worker checks approximately every 10 seconds and records the highest bidder or a no-bids result.

### Authentication

The browser stores the JWT in an HttpOnly cookie. The API checks the request origin for browser writes. The local setup keeps the signing key in .NET user secrets.

## Run locally

Use the .NET 10 SDK, EF Core CLI 10, Node.js 24, npm and Git. The commands below use PowerShell.

```powershell
git clone https://github.com/KaradiVaishnavi/BidFlow.git
Set-Location BidFlow
Set-Location BidFlow.API
dotnet restore
```

If `dotnet ef --version` is unavailable, install the CLI once.

```powershell
dotnet tool install --global dotnet-ef --version "10.*"
```

Generate a signing key once for the local checkout. Running these commands again replaces the key and invalidates existing sessions.

```powershell
$bytes = New-Object byte[] 64
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
dotnet user-secrets set "Jwt:Key" ([Convert]::ToBase64String($bytes))
dotnet user-secrets set "Jwt:Issuer" "BidFlow.API"
dotnet user-secrets set "Jwt:Audience" "BidFlow.UI"
dotnet user-secrets set "Jwt:ExpiryMinutes" "60"
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Data Source=BidFlow.db"
```

Apply the committed migrations and start the API.

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Development"
dotnet ef database update
dotnet run --no-launch-profile --urls http://localhost:5251
```

Open another terminal at the repository root.

```powershell
Set-Location bidflow-ui
npm ci
npm run dev -- --port 5173 --strictPort
```

Open [BidFlow](http://localhost:5173). Use these exact localhost ports for the configured API, cookie, origin and SignalR settings. A fresh database starts empty.

## Try a live auction

1. Register a seller and create a five-minute listing with a ₹5,000 starting price and ₹100 increment.
2. Open a private browser window, register a bidder and open the same listing. Leave the seller's details page visible.
3. Bid ₹5,100. Check both windows for the new price and history without refreshing. The seller can no longer edit or cancel the listing.
4. To reproduce the two-bidder demo, open a different browser or a separate browser profile for the second bidder. Bid ₹5,200 and check the first bidder's outbid notification. Ordinary tabs in the same profile share the sign-in cookie.
5. Let the timer expire. Bidding stops at the deadline. Wait for the worker to publish the winner.
6. Create a separate listing without bids and cancel it. Check the Cancelled filter in My Auctions and verify that the listing has disappeared from Explore.

## API

All HTTP paths below are relative to `http://localhost:5251/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Register, sign in or sign out |
| GET | `/auth/me` | Restore the current session |
| GET | `/auctions`, `/auctions/{id}` | Browse listings or inspect one auction |
| GET | `/auctions/my-auctions` | List the signed-in seller's auctions |
| POST | `/auctions` | Create a listing |
| PUT | `/auctions/{id}?version={version}` | Update an eligible listing |
| POST | `/auctions/{id}/cancel?version={version}` | Cancel an eligible listing |
| GET | `/auctions/{id}/bids` | Read bid history |
| POST | `/auctions/{id}/bids` | Submit an offer, for example `{"amount":5100}` |

The SignalR hub lives at `/auctionHub` outside the API prefix. Clients join auction-specific groups for `BidPlaced`, `ListingChanged` and `AuctionClosed` events.

## Scope

This portfolio project uses SQLite, a local image catalogue and a single API instance. It does not collect payments or arrange delivery. A multi-instance deployment would need shared storage, coordinated background work and a SignalR scale-out strategy.
