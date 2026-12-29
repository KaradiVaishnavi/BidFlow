import { useEffect, useState } from "react";
import { useMarketplaceSignalR } from "../hooks/useMarketplaceSignalR";
import {
    Search,
    X,
    SearchX,
    LoaderCircle,
    AlertCircle
} from "lucide-react";

import FeaturedAuction from "../components/FeaturedAuction";
import AuctionCard from "../components/AuctionCard";

import { getAllAuctions } from "../services/auctionService";

import type { Auction } from "../types/Auction";

import "../styles/Home.css";

type AuctionFilter = "All" | "Live" | "Upcoming" | "Closed";

const filters: AuctionFilter[] = [
    "All",
    "Live",
    "Upcoming",
    "Closed"
];

// Convert backend UTC timestamps to milliseconds
function getTimestamp(value: string) {

    const utcValue = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
        ? value
        : `${value}Z`;

    return new Date(utcValue).getTime();
}

function Home() {

    const [auctions, setAuctions] = useState<Auction[]>([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    const [activeFilter, setActiveFilter] =
        useState<AuctionFilter>("All");

    const [currentTime, setCurrentTime] = useState(Date.now);

    // Fetch all auctions
    useEffect(() => {

        let active = true;

        const fetchAuctions = async () => {

            try {

                const data = await getAllAuctions();

                if (active) {
                    setAuctions(data);
                }

            } catch {

                if (active) {
                    setError("Unable to load auctions.");
                }

            } finally {

                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchAuctions();

        return () => {
            active = false;
        };

    }, []);

    // Update auction statuses as time passes
    useEffect(() => {

        const timer = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);

        return () => clearInterval(timer);

    }, []);

    // Determine current auction status
    const getAuctionStatus = (
        auction: Auction
    ): Auction["status"] => {

        if (
            auction.status === "Closed" ||
            getTimestamp(auction.endTime) <= currentTime
        ) {
            return "Closed";
        }

        if (getTimestamp(auction.startTime) > currentTime) {
            return "Upcoming";
        }

        return "Live";
    };

    const updatedAuctions = auctions.map((auction) => ({
        ...auction,
        status: getAuctionStatus(auction)
    }));
    // Subscribe to live auctions
const liveAuctionIds = updatedAuctions
    .filter((auction) => auction.status === "Live")
    .map((auction) => auction.id);

// Homepage real-time updates
useMarketplaceSignalR({

    auctionIds: liveAuctionIds,

    // Update price immediately
    onBidPlaced: (data) => {

        console.log("Homepage bid received:", data);

        setAuctions((previousAuctions) =>

            previousAuctions.map((auction) => {

                if (
                    auction.id !== data.auctionId ||
                    auction.status === "Closed" ||
                    data.currentPrice <= auction.currentPrice
                ) {
                    return auction;
                }

                return {
                    ...auction,

                    currentPrice: data.currentPrice,

                    minimumNextBid: data.minimumNextBid
                };
            })
        );
    },

    // Update auction status
    onAuctionClosed: (data) => {

        console.log("Homepage auction closed:", data);

        setAuctions((previousAuctions) =>

            previousAuctions.map((auction) =>

                auction.id === data.auctionId
                    ? {
                        ...auction,

                        status: "Closed",

                        winnerId: data.winnerId,

                        winnerName: data.winnerName,

                        winningAmount: data.winningAmount,

                        currentPrice:
                            data.winningAmount ??
                            auction.currentPrice,

                        finalizedAt: data.finalizedAt,

                        minimumNextBid: null
                    }
                    : auction
            )
        );
    },

    // Recover missed updates after connection
    onConnected: async () => {

        try {

            const latestAuctions = await getAllAuctions();

            setAuctions((previousAuctions) => {

                return previousAuctions.map((auction) => {

                    const latest = latestAuctions.find(
                        (item) => item.id === auction.id
                    );

                    if (!latest) return auction;

                    return {
                        ...auction,

                        ...latest,

                        currentPrice: Math.max(
                            auction.currentPrice,
                            latest.currentPrice
                        ),

                        status: auction.status === "Closed"
                            ? "Closed"
                            : latest.status
                    };
                });
            });

        } catch (error) {

            console.error(
                "Unable to refresh marketplace:",
                error
            );
        }
    }
});

  const featuredAuction = updatedAuctions.find(
  (auction) => auction.status === "Live"
);

    // Search and filter auctions
    const filteredAuctions = updatedAuctions.filter(
        (auction) => {

            const matchesSearch = auction.title
                .toLowerCase()
                .includes(search.trim().toLowerCase());

            const matchesStatus =
                activeFilter === "All" ||
                auction.status === activeFilter;

            return matchesSearch && matchesStatus;
        }
    );

    // Loading state
    if (loading) {
        return (
            <div className="marketplace-state">

                <LoaderCircle
                    size={40}
                    className="loading-spinner"
                />

                <p>Loading auctions...</p>

            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="marketplace-state">

                <AlertCircle size={40} />

                <h3>{error}</h3>

                <button
                    className="btn-primary"
                    onClick={() => window.location.reload()}
                >
                    Try Again
                </button>

            </div>
        );
    }

    return (
        <>

            {/* Featured Banner */}
            {featuredAuction && (
                <FeaturedAuction auction={featuredAuction} />
            )}

            {/* Auction Marketplace */}
            <section className="marketplace">

                {/* Heading and Search */}
                <div className="marketplace-header">

                    <div className="marketplace-title">

                        <h2>Explore Auctions</h2>

                        <span className="auction-count">
                            {filteredAuctions.length}
                        </span>

                    </div>

                    <div className="auction-search">

                        <Search size={20} />

                        <input
                            type="text"
                            aria-label="Search auctions"
                            placeholder="Search auctions..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />

                        {search && (
                            <button
                                className="search-clear"
                                aria-label="Clear search"
                                onClick={() => setSearch("")}
                            >
                                <X size={18} />
                            </button>
                        )}

                    </div>

                </div>

                {/* Status Filters */}
                <div className="auction-filters">

                    {filters.map((filter) => (

                        <button
                            key={filter}
                            className={`filter-button ${
                                activeFilter === filter
                                    ? "active"
                                    : ""
                            }`}
                            aria-pressed={activeFilter === filter}
                            onClick={() => setActiveFilter(filter)}
                        >
                            {filter}
                        </button>

                    ))}

                </div>

                {/* Auction Cards */}
                {filteredAuctions.length > 0 ? (

                    <div className="auction-grid">

                      {filteredAuctions.map((auction, index) => (
    <AuctionCard
        key={auction.id}
        auction={auction}
        index={index}
    />
))}

                    </div>

                ) : (

                    <div className="marketplace-state">

                        <SearchX size={48} />

                        <h3>No auctions found</h3>

                        <p>
                            Try another search or change your filters.
                        </p>

                        <button
                            className="btn-outline"
                            onClick={() => {
                                setSearch("");
                                setActiveFilter("All");
                            }}
                        >
                            Clear Filters
                        </button>

                    </div>
                )}

            </section>

        </>
    );
}

export default Home;