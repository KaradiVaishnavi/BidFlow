import { Link } from "react-router-dom";
import { useRef } from "react";
import {
    motion,
    useInView,
    useReducedMotion
} from "motion/react";
import {
    ArrowUpRight,
    Clock3,
    ImageOff,
    Gavel
} from "lucide-react";
import type { MouseEvent } from "react";
import type { Auction } from "../types/Auction";
import { getAuctionImage } from "../utils/auctionImages";
import { useCountdown } from "../hooks/useCountdown";

import "../styles/AuctionCard.css";

interface AuctionCardProps {
    auction: Auction;
    index?: number;
}

function AuctionCard({
    auction,
    index = 0
}: AuctionCardProps) {

    const cardRef = useRef<HTMLAnchorElement>(null);

    const isInView = useInView(cardRef, {
        once: true,
        amount: 0.15
    });

    const animationDelay = (index % 3) * 0.14;
    const shouldReduceMotion = useReducedMotion();
const handleMouseMove = (
    event: MouseEvent<HTMLAnchorElement>
) => {
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    card.style.setProperty("--mouse-x", `${x}px`);
    card.style.setProperty("--mouse-y", `${y}px`);
};
   const image = getAuctionImage(
    auction.id,
    auction.imageUrl
);

    const { formattedTime, isExpired } =
        useCountdown(auction.endTime);

    const isClosed =
        isExpired || auction.status === "Closed";

    const status = isClosed
        ? "Closed"
        : auction.status;

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat("en-IN").format(price);
    };

    return (
     <Link
    ref={cardRef}
    to={`/auctions/${auction.id}`}
    state={{
        preview: {
            id: auction.id,
            title: auction.title,
            imageUrl: auction.imageUrl
        }
    }}
    onMouseMove={handleMouseMove}
    className={`auction-card ${
        isInView ? "card-revealed" : "card-hidden"
    }`}
    style={{
        animationDelay: `${animationDelay}s`
    }}

>

            {/* Product Image */}
          <motion.div
    className="auction-card-image"
    layoutId={
        shouldReduceMotion
            ? undefined
            : `auction-image-${auction.id}`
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
                        loading="lazy"
                    />
                ) : (
                    <div className="auction-image-placeholder">
                        <ImageOff size={42} />
                        <span>Image unavailable</span>
                    </div>
                )}

                {/* Countdown */}
                {!isClosed && status === "Live" && (
                    <div className="card-countdown">
                        <Clock3 size={15} />
                        {formattedTime}
                    </div>
                )}

                {/* Status Badge */}
                <div
                    className={`auction-status ${status.toLowerCase()}`}
                >
                    <span className="status-dot"></span>
                    {status}
                </div>

         </motion.div>

            {/* Product Information */}
            <div className="auction-card-content">

                <h3 className="auction-card-title">
                    {auction.title}
                </h3>

                <div className="auction-card-bottom">

                    <div className="auction-price-section">

                        <span className="auction-price-label">
                            <Gavel size={15} />

                            {isClosed
                                ? "Final Price"
                                : status === "Upcoming"
                                    ? "Starting Price"
                                    : "Current Bid"}
                        </span>

                        <span className="auction-card-price">
                            ₹{formatPrice(auction.currentPrice)}
                        </span>

                    </div>

                    <div className="auction-card-arrow">
                        <ArrowUpRight size={23} />
                    </div>

                </div>

            </div>

        </Link>
    );
}

export default AuctionCard;