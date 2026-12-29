import { useEffect, useRef, useState } from "react";
import {
    Link,
    useParams,
    useLocation
} from "react-router-dom";
import AnimatedPrice from "../components/AnimatedPrice";
import {
    motion,
    useReducedMotion
} from "motion/react";
import axios from "axios";
import { useAuth } from "../hooks/useAuth";
import {
    ArrowLeft,
    Clock3,
    Gavel,
    UserRound,
    Trophy,
    History,
    ImageOff,
    CalendarDays,
    TrendingUp,
    LoaderCircle,
    AlertCircle,
    ArrowUpRight,
    Wifi,
    WifiOff,
    BellRing
} from "lucide-react";
import { useAuctionSignalR } from "../hooks/useAuctionSignalR";

import type { Auction } from "../types/Auction";
import type { Bid } from "../types/Bid";

import {
    getAuctionById,
    getBidHistory,
    placeBid
} from "../services/auctionService";

import { getAuctionImage } from "../utils/auctionImages";

import {
    formatPrice,
    formatDateTime
} from "../utils/formatters";

import { useCountdown } from "../hooks/useCountdown";

import "../styles/AuctionDetails.css";

function AuctionDetails() {

    const { id } = useParams();

    const auctionId = Number(id);
    const location = useLocation();

const shouldReduceMotion = useReducedMotion();

const preview = location.state?.preview as
    | Pick<Auction, "id" | "title" | "imageUrl">
    | undefined;

const previewImage =
    preview?.id === auctionId
        ? getAuctionImage(
            preview.id,
            preview.imageUrl
        )
        : undefined;
    const { user, isAuthenticated } = useAuth();

const [bidLoading, setBidLoading] = useState(false);

const [bidError, setBidError] = useState("");

const [bidSuccess, setBidSuccess] = useState("");
const [notification, setNotification] = useState("");

const [notificationType, setNotificationType] =
    useState<"success" | "warning" | "info">("info");

const notificationTimer = useRef<number | undefined>(undefined);

const latestVersion = useRef(0);

const refreshSequence = useRef(0);

const showNotification = (
    message: string,
    type: "success" | "warning" | "info"
) => {

    setNotification(message);
    setNotificationType(type);

    window.clearTimeout(notificationTimer.current);

    notificationTimer.current = window.setTimeout(() => {
        setNotification("");
    }, 5000);
};

useEffect(() => {

    return () => {
        window.clearTimeout(notificationTimer.current);
    };

}, []);

    const [auction, setAuction] = useState<Auction | null>(null);

    const [bids, setBids] = useState<Bid[]>([]);
    const [latestBidAmount, setLatestBidAmount] =
    useState<number | null>(null);
    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [bidAmount, setBidAmount] = useState("");

    const { formattedTime, isExpired } = useCountdown(
        auction?.endTime ?? ""
    );

    // Fetch latest auction information
const refreshAuctionData = async (resetAmount = false) => {

    const requestId = ++refreshSequence.current;

    try {

        const [auctionData, bidData] = await Promise.all([
            getAuctionById(auctionId),
            getBidHistory(auctionId)
        ]);

        // Ignore outdated API responses
        if (requestId !== refreshSequence.current) {
            return;
        }

        setAuction(auctionData);
        setBids(bidData);

        setBidAmount((previousAmount) => {

            const minimum =
                auctionData.currentPrice +
                auctionData.minimumIncrement;

            return resetAmount || !previousAmount ||
                Number(previousAmount) < minimum
                ? String(minimum)
                : previousAmount;
        });

        setError("");

    } catch {

        if (requestId === refreshSequence.current) {

            if (!auction) {
                setError("Unable to load auction details.");
            } else {
                setBidError("Unable to refresh auction details.");
            }
        }

    } finally {

        if (requestId === refreshSequence.current) {
            setLoading(false);
        }
    }
};

// Initial data fetching
useEffect(() => {

    let active = true;

    latestVersion.current = 0;

    const fetchInitialData = async () => {

        const requestId = ++refreshSequence.current;

        try {

            setLoading(true);

            const [auctionData, bidData] = await Promise.all([
                getAuctionById(auctionId),
                getBidHistory(auctionId)
            ]);

            if (!active || requestId !== refreshSequence.current) {
                return;
            }

            setAuction(auctionData);
            setBids(bidData);

            setBidAmount(
                String(
                    auctionData.currentPrice +
                    auctionData.minimumIncrement
                )
            );

            setError("");

        } catch {

            if (active && requestId === refreshSequence.current) {
                setError("Unable to load auction details.");
            }

        } finally {

            if (active && requestId === refreshSequence.current) {
                setLoading(false);
            }
        }
    };

    void fetchInitialData();

    return () => {

        active = false;

        refreshSequence.current++;
    };

}, [auctionId]);

// SignalR real-time integration
const { isConnected } = useAuctionSignalR({

    auctionId,

    onListingChanged: event => {
        if (event.version <= latestVersion.current) return;
        latestVersion.current = event.version;
        setBidSuccess("");
        setBidError("");
        if (event.cancelledAt) {
            refreshSequence.current++;
            setAuction(a => a ? { ...a, version: event.version, status: "Cancelled",
                cancelledAt: event.cancelledAt, minimumNextBid: null } : a);
        } else {
            showNotification("The seller updated this auction. Review the new terms.", "info");
        }
        void refreshAuctionData(true);
    },
    // New bid received
    onBidPlaced: (data) => {

        // Ignore duplicate or outdated events
        if (data.version <= latestVersion.current) {
            return;
        }

        latestVersion.current = data.version;
        setLatestBidAmount(data.amount);
        console.log("BidPlaced event received:", data);

        // Update the current price immediately
        setAuction((previousAuction) => {

            if (!previousAuction) {
                return previousAuction;
            }

            return {
                ...previousAuction,

                currentPrice: data.currentPrice,

                minimumNextBid: data.minimumNextBid
            };
        });

        // Update minimum allowed bid
        setBidAmount((previousAmount) => {

            return Number(previousAmount) < data.minimumNextBid
                ? String(data.minimumNextBid)
                : previousAmount;
        });

        // Check whether current user placed this bid
        if (user?.userId === data.userId) {

            showNotification(
                `You placed a bid of ${formatPrice(data.amount)}!`,
                "success"
            );

        } else if (user?.userId === auction?.sellerId) {

            showNotification(
                `Your auction received a new bid of ${formatPrice(data.amount)}!`,
                "success"
            );

        } else {

    setBidSuccess("");

    const previousHighestBid = bids
        .filter((bid) => bid.amount < data.amount)
        .reduce<Bid | undefined>(
            (highest, bid) =>
                !highest || bid.amount > highest.amount
                    ? bid
                    : highest,
            undefined
        );

    if (
        user &&
        previousHighestBid?.userId === user.userId
    ) {

        showNotification(
            `You've been outbid! New highest bid is ${formatPrice(data.amount)}.`,
            "warning"
        );

    } else {

        showNotification(
            `New highest bid: ${formatPrice(data.amount)}`,
            "info"
        );
    }
}

        // Fetch updated bidder details and history
        void refreshAuctionData();
    },

    // Auction has ended
    onAuctionClosed: (data) => {

        if (data.version <= latestVersion.current) {
            return;
        }

        latestVersion.current = data.version;

        console.log("AuctionClosed event received:", data);

        setAuction((previousAuction) => {

            if (!previousAuction) {
                return previousAuction;
            }

            return {
                ...previousAuction,

                status: "Closed",

                winnerId: data.winnerId,

                winnerName: data.winnerName,

                winningAmount: data.winningAmount,

                finalizedAt: data.finalizedAt,

                minimumNextBid: null
            };
        });

        setBidSuccess("");
        setBidError("");

        if (data.winnerId === user?.userId) {

            showNotification(
                "Congratulations! You won this auction!",
                "success"
            );

        } else if (data.winnerName) {

            showNotification(
                `Auction closed. ${data.winnerName} won!`,
                "info"
            );

        } else {

            showNotification(
                "Auction closed without any bids.",
                "info"
            );
        }

        void refreshAuctionData();
    },

    // Refresh latest state after connection or reconnection
    onConnected: () => {

        console.log("Connected to auction group.");

        void refreshAuctionData();
    }
});
// Fallback when the closure notification is missed
useEffect(() => {

    if (
        !auction ||
        auction.id !== auctionId ||
        auction.cancelledAt ||
        !isExpired ||
        auction.finalizedAt
    ) {
        return;
    }

    let active = true;

    const timer = window.setInterval(async () => {

        try {

            const requestId = ++refreshSequence.current;

            const [auctionData, bidData] = await Promise.all([
                getAuctionById(auctionId),
                getBidHistory(auctionId)
            ]);

            if (
                active &&
                requestId === refreshSequence.current
            ) {
                setAuction(auctionData);
                setBids(bidData);
            }

        } catch {
            console.warn("Retrying auction finalization check.");
        }

    }, 5000);

    return () => {
        active = false;
        window.clearInterval(timer);
    };

}, [auction, auctionId, isExpired]);

   // Loading state
if (loading) {

    if (previewImage && preview) {
        return (
            <div className="auction-details-page">

                <div className="auction-page-topbar">

                    <Link to="/" className="auction-back">
                        <ArrowLeft size={19} />
                        Back to Auctions
                    </Link>

                </div>

                <div className="auction-details-layout">

                    <div className="auction-left">

                        <motion.div
                            className="details-image-container"
                            layoutId={
                                shouldReduceMotion
                                    ? undefined
                                    : `auction-image-${auctionId}`
                            }
                            transition={{
                                layout: {
                                    duration: 0.8,
                                    ease: [0.22, 1, 0.36, 1]
                                }
                            }}
                        >
                            <img
                                src={previewImage}
                                alt={preview.title}
                                className="details-image"
                            />
                        </motion.div>

                    </div>

                    <div className="auction-right">

                        <div className="marketplace-state">
                            <LoaderCircle
                                size={36}
                                className="loading-spinner"
                            />

                            <p>Loading auction details...</p>
                        </div>

                    </div>

                </div>

            </div>
        );
    }

    return (
        <div className="marketplace-state">

            <LoaderCircle
                size={42}
                className="loading-spinner"
            />

            <p>Loading auction details...</p>

        </div>
    );
}

    // Error state
    if (error || !auction) {
        return (
            <div className="marketplace-state">

                <AlertCircle size={42} />

                <h3>{error || "Auction not found."}</h3>

                <Link to="/" className="btn-primary">
                    Back to Auctions
                </Link>

            </div>
        );
    }

    if (auction.status === "Cancelled" || auction.cancelledAt) {
        return <div className="marketplace-state" role="status">
            <AlertCircle size={38} />
            <h2>Auction cancelled</h2>
            <p>The seller cancelled “{auction.title}”. Bidding is unavailable.</p>
            <Link className="btn-primary" to={auction.sellerId === user?.userId ? "/my-auctions" : "/"}>
                {auction.sellerId === user?.userId ? "My Auctions" : "Back to Auctions"}
            </Link>
        </div>;
    }

    const image = getAuctionImage(
    auction.id,
    auction.imageUrl
);

    const isClosed =
        auction.status === "Closed" || isExpired;

    const isUpcoming =
        auction.status === "Upcoming" && !isClosed;

    const status = isClosed
        ? "Closed"
        : isUpcoming
            ? "Upcoming"
            : "Live";

    const minimumBid =
        auction.currentPrice + auction.minimumIncrement;
    const isSeller = user?.userId === auction.sellerId;
    const quickBidOptions = [
        auction.minimumIncrement,
        auction.minimumIncrement * 5,
        auction.minimumIncrement * 10
    ];

    const highestBid = bids.reduce<Bid | undefined>(
        (highest, bid) =>
            !highest || bid.amount > highest.amount
                ? bid
                : highest,
        undefined
    );
    const handlePlaceBid = async () => {

    if (bidLoading) return;

    setBidError("");
    setBidSuccess("");

    const amount = Number(bidAmount);

    // Validate authentication
    if (!isAuthenticated) {
        setBidError("Please sign in to place a bid.");
        return;
    }

    // Validate seller
    if (isSeller) {
        setBidError("You cannot bid on your own auction.");
        return;
    }

    // Validate auction status
    if (isClosed || isUpcoming) {
        setBidError("This auction is not accepting bids.");
        return;
    }

    // Validate amount
    if (!Number.isInteger(amount) || amount <= 0) {
        setBidError("Please enter a valid whole-number amount.");
        return;
    }

    if (amount > 2147483647) {
        setBidError("Bid amount exceeds the supported limit.");
        return;
    }

    // Validate minimum bid
    if (amount < minimumBid) {
        setBidError(
            `Minimum bid amount is ${formatPrice(minimumBid)}.`
        );
        return;
    }

    try {

        setBidLoading(true);

        // Submit bid to backend
        await placeBid(auctionId, amount);

        setBidSuccess(
            `Your bid of ${formatPrice(amount)} was placed successfully!`
        );

        // Refresh auction details and bid history
        await refreshAuctionData();

    } catch (error) {

        if (axios.isAxiosError(error)) {

            const status = error.response?.status;

            const message = error.response?.data?.message;

            switch (status) {

                case 400:
                    setBidError(
                        message || "Invalid bid amount."
                    );
                    break;

                case 401:
                    setBidError(
                        "Your session has expired. Please sign in again."
                    );
                    break;

                case 403:
                    setBidError(
                        "You cannot bid on your own auction."
                    );
                    break;

                case 409:
                    setBidError(
                        "Another user placed a bid. The price has changed."
                    );
                    break;

                default:
                    setBidError(
                        "Could not confirm your bid. Check bid history before retrying."
                    );
            }

            // Refresh stale auction data
           if (status === 400 || status === 409) {
    await refreshAuctionData();
}

        } else {

            setBidError("Something went wrong.");
        }

    } finally {

        setBidLoading(false);
    }
};

    return (
        <div className="auction-details-page">

            {/* Back Navigation */}
           {/* Navigation and Connection Status */}

<div className="auction-page-topbar">

    <Link to="/" className="auction-back">

        <ArrowLeft size={19} />

        Back to Auctions

    </Link>

    <div
        className={`connection-status ${
            isConnected ? "connected" : "disconnected"
        }`}
    >
        {isConnected ? (

            <>
                <Wifi size={16} />

                Live Connected
            </>

        ) : (

            <>
                <WifiOff size={16} />

                Connecting...
            </>

        )}
    </div>

</div>

{/* Real-Time Notification */}

{notification && (

    <div
        className={`live-notification ${notificationType}`}
        role="status"
    >

        <BellRing size={22} />

        <span>{notification}</span>

        <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotification("")}
        >
            ×
        </button>

    </div>
)}

            {/* Main Product Section */}
            <div className="auction-details-layout">

                {/* LEFT SECTION */}
                <div className="auction-left">

                    {/* Product Image */}
                   <motion.div
    className="details-image-container"
    layoutId={
        shouldReduceMotion
            ? undefined
            : `auction-image-${auctionId}`
    }
    transition={{
        layout: {
            duration: 0.8,
            ease: [0.22, 1, 0.36, 1]
        }
    }}
>

                        {image ? (
                            <img
                                src={image}
                                alt={auction.title}
                                className="details-image"
                            />
                        ) : (
                            <div className="details-image-placeholder">

                                <ImageOff size={60} />

                                <span>Image unavailable</span>

                            </div>
                        )}

                        <div
                            className={`details-status ${status.toLowerCase()}`}
                        >
                            <span className="status-dot"></span>

                            {status}
                        </div>

                        <div className="auction-lot">
                            LOT #{String(auction.id).padStart(4, "0")}
                        </div>

                    </motion.div>

                    {/* Product Description */}
                    <div className="card details-description">

                        <h2>About this item</h2>

                        <p>{auction.description}</p>

                    </div>

                    {/* Auction Information */}
                    <div className="card auction-information">

                        <h2>Auction Details</h2>

                        <div className="information-row">

                            <span>
                                <UserRound size={17} />
                                Seller
                            </span>

                            <strong>{auction.sellerName}</strong>

                        </div>

                        <div className="information-row">

                            <span>
                                <Gavel size={17} />
                                Starting Price
                            </span>

                            <strong>
                                {formatPrice(auction.startingPrice)}
                            </strong>

                        </div>

                        <div className="information-row">

                            <span>
                                <TrendingUp size={17} />
                                Minimum Increment
                            </span>

                            <strong>
                                {formatPrice(auction.minimumIncrement)}
                            </strong>

                        </div>

                        <div className="information-row">

                            <span>
                                <CalendarDays size={17} />
                                Start Time
                            </span>

                            <strong>
                                {formatDateTime(auction.startTime)}
                            </strong>

                        </div>

                        <div className="information-row">

                            <span>
                                <Clock3 size={17} />
                                End Time
                            </span>

                            <strong>
                                {formatDateTime(auction.endTime)}
                            </strong>

                        </div>

                    </div>

                </div>

                {/* RIGHT SECTION */}
                <div className="auction-right">

                    {/* Bidding Panel */}
                    <div className="card bidding-panel">

                        <div className="bidding-header">

                            <span className="bidding-category">
                                <Gavel size={17} />

                                {isClosed
                                    ? "AUCTION RESULT"
                                    : isUpcoming
                                        ? "UPCOMING AUCTION"
                                        : "LIVE AUCTION"}
                            </span>

                            <span className="total-bids">
                                {bids.length} {bids.length === 1
                                    ? "Bid"
                                    : "Bids"}
                            </span>

                        </div>

                        <h1 className="details-product-title">
                            {auction.title}
                        </h1>

                        <div className="details-seller">

                            <div className="seller-avatar">
                                {auction.sellerName?.charAt(0).toUpperCase()}
                            </div>

                            <span>
                                Listed by
                                <strong> {auction.sellerName}</strong>
                            </span>

                        </div>

                        {/* Current Price */}
                        <div className="bid-price-container">

                            <div className="bid-price-block">

                                <span>
                                    {isClosed
                                        ? auction.winnerId
                                            ? "Winning Bid"
                                            : "Starting Price"
                                        : bids.length
                                            ? "Current Bid"
                                            : "Starting Price"}
                                </span>

                                <h2>
    {isClosed ? (
        formatPrice(auction.currentPrice)
    ) : (
        <AnimatedPrice
            key={auction.id}
            value={auction.currentPrice}
        />
    )}
</h2>

                            </div>

                            <div className="bid-time-block">

                                <span>
                                    {isClosed
                                        ? "Status"
                                        : "Ends In"}
                                </span>

                                <h2 className={isClosed ? "closed-text" : ""}>

                                    {isClosed
                                        ? "Closed"
                                        : formattedTime}

                                </h2>

                            </div>

                        </div>

                        {/* Highest Bidder */}
                        {!isClosed && highestBid && (

                            <div
    className={`highest-bidder ${
        user &&
        highestBid.userId === user.userId &&
        highestBid.amount === auction.currentPrice
            ? "leading-bidder"
            : ""
    }`}
>

                                <Trophy size={19} />

                                <span>
                                    Highest bidder
                                    <strong>
                                        {" "}{highestBid.bidderName}
                                    </strong>
                                </span>

                            </div>
                        )}

                        {/* Winner Announcement */}
                        {isClosed && (

                            <div className="winner-panel">

                                <div className="winner-trophy">
                                    <Trophy size={34} />
                                </div>

                                {auction.winnerId ? (
                                    <>
                                        <span>AUCTION WINNER</span>

                                        <h2>{auction.winnerName}</h2>

                                        <p>
                                            Winning bid of{" "}
                                            {formatPrice(
                                                auction.winningAmount ??
                                                auction.currentPrice
                                            )}
                                        </p>
                                    </>
                                ) : auction.finalizedAt ? (
                                    <>
                                        <h2>Auction Closed</h2>
                                        <p>No bids were received.</p>
                                    </>
                                ) : (
                                    <>
                                        <h2>Auction Ended</h2>
                                       <p>
    {auction.finalizedAt
        ? "Auction ended without any bids."
        : "Finalizing auction results..."}
</p>
                                    </>
                                )}

                            </div>
                        )}

                       {/* Guest User */}

{!isClosed && !isUpcoming && !isAuthenticated && (

    <div className="guest-bid-section">

        <Gavel size={32} />

        <h3>Ready to place a bid?</h3>

        <p>
            Sign in to participate in this auction.
        </p>

        <Link
            to="/login"
            state={{ from: `/auctions/${auctionId}` }}
            className="btn-primary"
        >
            Sign In to Bid

            <ArrowUpRight size={20} />
        </Link>

    </div>
)}

{/* Seller View */}

{!isClosed && !isUpcoming && isSeller && (

    <div className="seller-notice">

        <UserRound size={22} />

        <div>

            <h4>This is your auction</h4>

            <p>
                You can monitor live bids and track
                your auction progress here.
            </p>

        </div>

    </div>
)}

{/* Authenticated Bidder */}

{!isClosed &&
 !isUpcoming &&
 isAuthenticated &&
 !isSeller && (

    <div className="place-bid-section">

        <label
            htmlFor="bidAmount"
            className="bid-input-label"
        >
            Your Bid
        </label>

        <div className="bid-input-wrapper">

            <span>₹</span>

            <input
                id="bidAmount"
                type="number"
                min={minimumBid}
                step={1}
                value={bidAmount}
                disabled={bidLoading}
                onChange={(event) => {
                    setBidAmount(event.target.value);
                    setBidError("");
                    setBidSuccess("");
                }}
            />

        </div>

        <p className="minimum-bid-text">

            Minimum bid{" "}

            <strong>
                {formatPrice(minimumBid)}
            </strong>

        </p>

        {/* Quick Bid Buttons */}

        <div className="quick-bid-buttons">

            {quickBidOptions.map((increment) => (

                <button
                    key={increment}
                    disabled={bidLoading}
                    onClick={() => {

                        setBidAmount(
                            String(
                                auction.currentPrice + increment
                            )
                        );

                        setBidError("");
                        setBidSuccess("");
                    }}
                >
                    + {formatPrice(increment)}
                </button>

            ))}

        </div>

        {/* Place Bid */}

        <button
            className="btn-primary place-bid-button"
            onClick={handlePlaceBid}
            disabled={bidLoading}
        >

            {bidLoading ? (

                <>
                    <LoaderCircle
                        size={21}
                        className="loading-spinner"
                    />

                    Placing Bid...
                </>

            ) : (

                <>
                    <Gavel size={21} />

                    Place Bid

                    <ArrowUpRight size={20} />
                </>

            )}

        </button>

    </div>
)}

{/* Bid Feedback */}

{bidError && (

    <div className="bid-feedback bid-error" role="alert">

        <AlertCircle size={19} />

        {bidError}

    </div>
)}

{bidSuccess && (

    <div className="bid-feedback bid-success" role="status">

        <Trophy size={19} />

        {bidSuccess}

    </div>
)}

                        {isUpcoming && (
                            <div className="highest-bidder">
                                <Clock3 size={19} />
                                Bidding opens on{" "}
                                {formatDateTime(auction.startTime)}
                            </div>
                        )}

                    </div>

                    {/* Bid History */}
                    <div className="card bid-history-panel">

                        <div className="bid-history-header">

                            <h2>
                                <History size={22} />
                                Bid History
                            </h2>

                            <span className="total-bids">
                                {bids.length}
                            </span>

                        </div>

                        {bids.length === 0 ? (

                            <div className="empty-bid-history">

                                <Gavel size={36} />

                                <p>No bids yet</p>

                                {!isClosed && (
                                    <span>
                                        Be the first to place a bid.
                                    </span>
                                )}

                            </div>

                        ) : (

                            <div className="bid-history-list">

                                {bids.map((bid) => (

                                   <div
    key={bid.id}
    className={`bid-history-row ${
        bid.amount === latestBidAmount
            ? "new-bid-entry"
            : ""
    }`}
>

                                        <div className="bidder-avatar">
                                            {bid.bidderName
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div className="bidder-details">

                                            <h4>{bid.bidderName}</h4>

                                            <span>
                                                {formatDateTime(
                                                    bid.createdAt
                                                )}
                                            </span>

                                        </div>

                                        <div className="bid-history-amount">

                                            <strong>
                                                {formatPrice(bid.amount)}
                                            </strong>

                                            {bid.id === highestBid?.id && (
                                                <span>
                                                    {auction.winnerId
                                                        ? "Winner"
                                                        : "Highest Bid"}
                                                </span>
                                            )}

                                        </div>

                                    </div>

                                ))}

                            </div>
                        )}

                    </div>

                </div>

            </div>

        </div>
    );
}

export default AuctionDetails;