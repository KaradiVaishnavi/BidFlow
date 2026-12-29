import { useEffect, useState } from "react";
import StatCounter from "../components/StatCounter";
import {
    Link,
    Navigate
} from "react-router-dom";

import {
    Gavel,
    Radio,
    CircleCheck,
    IndianRupee,
    Plus,
    Search,
    ArrowUpRight,
    Trophy,
    LoaderCircle,
    ImageOff,
    PackageOpen,
    RefreshCw,
    X
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

import { getMyAuctions } from "../services/auctionService";

import { getAuctionImage } from "../utils/auctionImages";

import {
    formatPrice,
    formatDateTime
} from "../utils/formatters";

import type { Auction } from "../types/Auction";

import { motion, useReducedMotion } from "motion/react";
import { useCountdown } from "../hooks/useCountdown";
import "../styles/MyAuctions.css";
import "../styles/SellerStudio.css";

function TimeLeft({ endTime }: { endTime: string }) {
    const { formattedTime, isExpired } = useCountdown(endTime);
    return <small className="studio-clock">
        {isExpired ? "Awaiting results" : formattedTime + " left"}
    </small>;
}

type AuctionFilter = "All" | "Live" | "Upcoming" | "Closed";

const filters: AuctionFilter[] = [
    "All",
    "Live",
    "Upcoming",
    "Closed"
];

function MyAuctions() {
    const reduced = useReducedMotion();

    const { user, isAuthenticated } = useAuth();

    const [auctions, setAuctions] = useState<Auction[]>([]);

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");

    const [search, setSearch] = useState("");

    const [activeFilter, setActiveFilter] =
        useState<AuctionFilter>("All");

    const [refreshKey, setRefreshKey] = useState(0);

    // Fetch seller's auctions
    useEffect(() => {

        if (!isAuthenticated) return;

        let active = true;

        const fetchAuctions = async () => {

            try {

                setRefreshing(true);

                const data = await getMyAuctions();

                if (active) {
                    setAuctions(data);
                    setError("");
                }

            } catch {

                if (active) {
                    setError("Unable to load your auctions.");
                }

            } finally {

                if (active) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        };

        void fetchAuctions();

        // Refresh dashboard every 30 seconds
        const timer = window.setInterval(() => {
            void fetchAuctions();
        }, 30000);

        return () => {
            active = false;
            window.clearInterval(timer);
        };

    }, [isAuthenticated, user?.userId, refreshKey]);

    // Protect page
    if (!isAuthenticated) {

        return (
            <Navigate
                to="/login"
                state={{ from: "/my-auctions" }}
                replace
            />
        );
    }

    // Loading state
    if (loading) {

        return (
            <div className="marketplace-state">

                <LoaderCircle
                    size={42}
                    className="loading-spinner"
                />

                <p>Loading your auctions...</p>

            </div>
        );
    }

    // Dashboard statistics
    const totalAuctions = auctions.length;

    const liveAuctions = auctions.filter(
        (auction) => auction.status === "Live"
    ).length;

    const closedAuctions = auctions.filter(
        (auction) => auction.status === "Closed"
    ).length;

    const totalWinningValue = auctions.reduce(
        (total, auction) =>
            total + (auction.winningAmount ?? 0),
        0
    );

    const statistics = [
        {
            title: "Total Auctions",
            value: totalAuctions,
            icon: Gavel,
            color: "gold"
        },
        {
            title: "Live Auctions",
            value: liveAuctions,
            icon: Radio,
            color: "green"
        },
        {
            title: "Closed Auctions",
            value: closedAuctions,
            icon: CircleCheck,
            color: "blue"
        },
        {
            title: "Winning Bid Value",
            value: formatPrice(totalWinningValue),
            icon: IndianRupee,
            color: "purple"
        }
    ];

    // Search and filter
    const filteredAuctions = auctions.filter((auction) => {

        const matchesSearch = auction.title
            .toLowerCase()
            .includes(search.trim().toLowerCase());

        const matchesFilter =
            activeFilter === "All" ||
            auction.status === activeFilter;

        return matchesSearch && matchesFilter;
    });

    return (
        <div className="my-auctions-page">
            <div className="studio-eyebrow">Seller dashboard</div>

            {/* Dashboard Header */}

            <div className="dashboard-header">

                <div>

                    <h1>My Auctions</h1>

                    <p>
                        Welcome back, {user?.name}.
                        Manage your listings and track auction results.
                    </p>

                </div>

                <Link
                    to="/create-auction"
                    className="btn-primary"
                >
                    <Plus size={20} />

                    Create Auction
                </Link>

            </div>

            {/* Error Message */}

            {error && (

                <div className="dashboard-error" role="alert">

                    <span>{error}</span>

                    <button
                        onClick={() =>
                            setRefreshKey((previous) => previous + 1)
                        }
                    >
                        Retry
                    </button>

                </div>
            )}

            {/* Statistics Cards */}

            <div className="dashboard-stats">

                {statistics.map((stat) => {

                    const Icon = stat.icon;

                    return (
                        <div
                            className="card dashboard-stat-card"
                            key={stat.title}
                        >

                            <div
                                className={`dashboard-stat-icon ${stat.color}`}
                            >
                                <Icon size={24} />
                            </div>

                            <div className="dashboard-stat-content">

                                <span>{stat.title}</span>

                                <h2><StatCounter>{stat.value}</StatCounter></h2>

                            </div>

                        </div>
                    );
                })}

            </div>

            {/* Auction Listing */}

            <div className="card dashboard-listings">
                <div className="studio-track" aria-hidden="true">
                    <i style={{ width: (totalAuctions ? 100 * liveAuctions / totalAuctions : 0) + "%" }} />
                </div>
                <div className="studio-mix">{liveAuctions} live · {closedAuctions} closed · {totalAuctions - liveAuctions - closedAuctions} upcoming</div>

                {/* Table Header */}

                <div className="listings-header">

                    <div className="listings-title">

                        <h2>Your Listings</h2>

                        <span className="auction-count">
                            {filteredAuctions.length}
                        </span>

                    </div>

                    <div className="listings-actions">

                        <div className="auction-search">

                            <Search size={19} />

                            <input
                                type="text"
                                placeholder="Search your auctions..."
                                aria-label="Search your auctions"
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
                                    <X size={17} />
                                </button>
                            )}

                        </div>

                        <button
                            className="dashboard-refresh"
                            title="Refresh auctions"
                            aria-label="Refresh auctions"
                            disabled={refreshing}
                            onClick={() =>
                                setRefreshKey((previous) => previous + 1)
                            }
                        >
                            <RefreshCw
                                size={19}
                                className={
                                    refreshing ? "loading-spinner" : ""
                                }
                            />
                        </button>

                    </div>

                </div>

                {/* Filters */}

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
                            onClick={() =>
                                setActiveFilter(filter)
                            }
                        >
                            {activeFilter === filter && (
                                <motion.span className="studio-pill" aria-hidden="true"
                                    layoutId={reduced ? undefined : "seller-filter-pill"}
                                    transition={{ duration: reduced ? 0 : 0.29, ease: [0.22, 1, 0.36, 1] }} />
                            )}
                            <span className="studio-filter-text">{filter}</span>
                        </button>
                    ))}

                </div>

                {/* Auction Table */}

                {filteredAuctions.length > 0 ? (

                    <div className="auction-table-wrapper">

                        <table className="auction-table">

                            <thead>

                                <tr>
                                    <th>Product</th>
                                    <th>Starting Price</th>
                                    <th>Current / Final</th>
                                    <th>Status</th>
                                    <th>Winner</th>
                                    <th>End Time</th>
                                    <th>Action</th>
                                </tr>

                            </thead>

                            <tbody>

                                {filteredAuctions.map((auction) => {

                                    const image = getAuctionImage(
                                        auction.id,
                                        auction.imageUrl
                                    );

                                    return (
                                        <tr key={auction.id} className={auction.status === "Closed" && auction.winnerName ? "studio-sold" : undefined}>

                                            {/* Product */}

                                            <td>

                                                <Link
                                                    to={`/auctions/${auction.id}`}
                                                    className="table-product"
                                                >

                                                    {image ? (

                                                        <img
                                                            src={image}
                                                            alt={auction.title}
                                                            loading="lazy"
                                                        />

                                                    ) : (

                                                        <div className="table-image-placeholder">
                                                            <ImageOff size={22} />
                                                        </div>
                                                    )}

                                                    <div>

                                                        <h4>
                                                            {auction.title}
                                                        </h4>

                                                        <span>
                                                            LOT #
                                                            {String(auction.id)
                                                                .padStart(4, "0")}
                                                        </span>

                                                    </div>

                                                </Link>

                                            </td>

                                            {/* Starting Price */}

                                            <td>
                                                {formatPrice(
                                                    auction.startingPrice
                                                )}
                                            </td>

                                            {/* Current Price */}

                                            <td>

                                                <strong className="table-price">
                                                    {formatPrice(
                                                        auction.currentPrice
                                                    )}
                                                </strong>

                                            </td>

                                            {/* Status */}

                                            <td>

                                                <span
                                                    className={`table-status ${
                                                        auction.status.toLowerCase()
                                                    }`}
                                                >
                                                    <span className="status-dot" />

                                                    {auction.status}
                                                </span>

                                            </td>

                                            {/* Winner */}

                                            <td>

                                                {auction.winnerName ? (

                                                    <div className="table-winner">

                                                        <Trophy size={16} />

                                                        {auction.winnerName}

                                                    </div>

                                                ) : auction.status === "Closed" ? (

                                                    <span className="table-muted">

                                                        {auction.finalizedAt
                                                            ? "No bids"
                                                            : "Finalizing..."}

                                                    </span>

                                                ) : (

                                                    <span className="table-muted">
                                                        —
                                                    </span>
                                                )}

                                            </td>

                                            {/* End Time */}

                                            <td>

                                                <span className="table-date">
                                                    {formatDateTime(
                                                        auction.endTime
                                                    )}
                                                </span>
                                                {auction.status === "Live" && (
                                                    <TimeLeft endTime={auction.endTime} />
                                                )}

                                            </td>

                                            {/* View Auction */}

                                            <td>

                                                <Link
                                                    to={`/auctions/${auction.id}`}
                                                    className="table-view-button"
                                                    aria-label={`View ${auction.title}`}
                                                >
                                                    <ArrowUpRight size={20} />

                                                </Link>

                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                ) : (

                    <div className="marketplace-state">

                        <PackageOpen size={52} />

                        <h3>
                            {auctions.length === 0
                                ? "No auctions created yet"
                                : "No matching auctions"}
                        </h3>

                        <p>
                            {auctions.length === 0
                                ? "Create your first auction to get started."
                                : "Try another search or filter."}
                        </p>

                        {auctions.length === 0 ? (

                            <Link
                                to="/create-auction"
                                className="btn-primary"
                            >
                                <Plus size={18} />

                                Create Auction
                            </Link>

                        ) : (

                            <button
                                className="btn-outline"
                                onClick={() => {
                                    setSearch("");
                                    setActiveFilter("All");
                                }}
                            >
                                Clear Filters
                            </button>
                        )}

                    </div>
                )}

            </div>

        </div>
    );
}

export default MyAuctions;
