import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";

import type { Auction } from "../types/Auction";
import { useCountdown } from "../hooks/useCountdown";
import { getAuctionImage } from "../utils/auctionImages";

import watchBanner from "../assets/watch-banner.png";
import AnimatedPrice from "./AnimatedPrice";
import "../styles/FeaturedAuction.css";

interface FeaturedAuctionProps {
    auction: Auction;
}

function FeaturedAuction({
    auction
}: FeaturedAuctionProps) {

    const { formattedTime, isExpired } =
        useCountdown(auction.endTime);

    const shouldReduceMotion = useReducedMotion();

    const isClosed =
        isExpired || auction.status === "Closed";

    const featuredImage =
        getAuctionImage(auction.id, auction.imageUrl) === "/images/watch-banner.png"
            ? watchBanner
            : getAuctionImage(auction.id, auction.imageUrl);

    

    const ease = [0.22, 1, 0.36, 1] as const;

    return (
        <motion.section
            className="featured-auction"
            initial={
                shouldReduceMotion
                    ? false
                    : {
                        clipPath:
                            "inset(25% 30% 25% 30% round 24px)",
                        opacity: 0
                    }
            }
            animate={{
                clipPath:
                    "inset(0% 0% 0% 0% round 24px)",
                opacity: 1
            }}
            transition={{
                duration: 1.3,
                ease
            }}
        >

            {/* Cinematic product image */}
            <motion.div
                className="featured-image"
                initial={
                    shouldReduceMotion
                        ? false
                        : {
                            scale: 1.25,
                            opacity: 0
                        }
                }
                animate={{
                    scale: 1,
                    opacity: 1
                }}
                transition={{
                    duration: 1.8,
                    ease
                }}
            >
                {featuredImage && (
                    <img
                        src={featuredImage}
                        alt={auction.title}
                    />
                )}
            </motion.div>

            {/* Dark gradient overlay */}
            <div className="featured-overlay"></div>

            {/* Auction information */}
            <div className="featured-content">

                <motion.div
                    className="featured-label"
                    initial={
                        shouldReduceMotion
                            ? false
                            : { opacity: 0, y: 20 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.7,
                        delay: 0.4,
                        ease
                    }}
                >
                    <span className="featured-dot"></span>

                    FEATURED AUCTION
                </motion.div>

                {/* Masked title reveal */}
                <div style={{ overflow: "hidden" }}>
                    <motion.h1
                        className="featured-title"
                        initial={
                            shouldReduceMotion
                                ? false
                                : { y: "110%", opacity: 0 }
                        }
                        animate={{
                            y: "0%",
                            opacity: 1
                        }}
                        transition={{
                            duration: 0.9,
                            delay: 0.55,
                            ease
                        }}
                    >
                        {auction.title}
                    </motion.h1>
                </div>

                <motion.div
                    className="featured-stats"
                    initial={
                        shouldReduceMotion
                            ? false
                            : { opacity: 0, y: 25 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.8,
                        delay: 0.75,
                        ease
                    }}
                >

                    <div className="featured-stat">

                        <span className="stat-label">
                            {isClosed
                                ? "Final Price"
                                : "Current Bid"}
                        </span>

                        <AnimatedPrice
    key={auction.id}
    value={auction.currentPrice}
    className="featured-price"
/>

                    </div>

                    <div className="featured-divider"></div>

                    <div className="featured-stat">

                        <span className="stat-label">
                            {isClosed ? "Status" : "Ends In"}
                        </span>

                        <span
                            className={`featured-timer ${
                                isClosed ? "expired" : ""
                            }`}
                        >
                            {isClosed
                                ? "Closed"
                                : formattedTime}
                        </span>

                    </div>

                </motion.div>

                {/* Animated CTA */}
                <motion.div
                    initial={
                        shouldReduceMotion
                            ? false
                            : { opacity: 0, y: 20 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.7,
                        delay: 0.95,
                        ease
                    }}
                >
                    <Link
                        to={`/auctions/${auction.id}`}
                        className="featured-button"
                    >
                        View Auction

                        <ArrowUpRight
                            size={23}
                            strokeWidth={2.3}
                        />
                    </Link>
                </motion.div>

            </div>

        </motion.section>
    );
}

export default FeaturedAuction;