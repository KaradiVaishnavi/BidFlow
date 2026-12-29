import { useEffect, useRef } from "react";

import {
    HubConnectionBuilder,
    HubConnectionState,
    LogLevel
} from "@microsoft/signalr";

interface MarketplaceBidEvent {
    auctionId: number;
    currentPrice: number;
    minimumNextBid: number;
    version: number;
}

interface MarketplaceClosedEvent {
    auctionId: number;
    winnerId: number | null;
    winnerName: string | null;
    winningAmount: number | null;
    finalizedAt: string;
    version: number;
}

type ListingChange = { auctionId: number; version: number; cancelledAt: string | null };

interface MarketplaceSignalRProps {
    auctionIds: number[];

    onBidPlaced: (data: MarketplaceBidEvent) => void;

    onAuctionClosed: (
        data: MarketplaceClosedEvent
    ) => void;

    onListingChanged: (event: ListingChange) => void;
    onConnected: () => void;
}

export function useMarketplaceSignalR({
    auctionIds,
    onBidPlaced,
    onListingChanged,
    onAuctionClosed,
    onConnected
}: MarketplaceSignalRProps) {

    const listingHandler = useRef(onListingChanged);
    const bidHandler = useRef(onBidPlaced);

    const closedHandler = useRef(onAuctionClosed);

    const connectedHandler = useRef(onConnected);

    // Stable dependency for auction groups
    const auctionKey = [...new Set(auctionIds)]
        .sort((a, b) => a - b)
        .join(",");

    useEffect(() => {

        listingHandler.current = onListingChanged;
        bidHandler.current = onBidPlaced;

        closedHandler.current = onAuctionClosed;

        connectedHandler.current = onConnected;

    }, [onBidPlaced, onAuctionClosed, onConnected, onListingChanged]);

    useEffect(() => {

        if (!auctionKey) return;

        const ids = auctionKey.split(",").map(Number);

        let disposed = false;

        let retryTimer: number | undefined;

        const connection = new HubConnectionBuilder()
            .withUrl("http://localhost:5251/auctionHub")
            .withAutomaticReconnect([0, 2000, 5000, 10000])
            .configureLogging(LogLevel.Warning)
            .build();

        connection.on("ListingChanged", (event: ListingChange) => {
            if (!disposed && ids.includes(event.auctionId)) listingHandler.current(event);
        });

        // Subscribe to bid updates
        connection.on(
            "BidPlaced",
            (data: MarketplaceBidEvent) => {

                if (!disposed) {
                    bidHandler.current(data);
                }
            }
        );

        // Subscribe to auction closure
        connection.on(
            "AuctionClosed",
            (data: MarketplaceClosedEvent) => {

                if (!disposed) {
                    closedHandler.current(data);
                }
            }
        );

        // Join all active auction groups
        const joinGroups = async () => {

            await Promise.all(
                ids.map((id) =>
                    connection.invoke("JoinAuction", id)
                )
            );

            if (disposed) return;

            console.log(
                "Marketplace connected to auctions:",
                ids
            );

            connectedHandler.current();
        };

        const scheduleRetry = () => {

            if (disposed) return;

            window.clearTimeout(retryTimer);

            retryTimer = window.setTimeout(() => {
                void startConnection();
            }, 5000);
        };

        const startConnection = async () => {

            if (disposed) return;

            try {

                if (
                    connection.state ===
                    HubConnectionState.Disconnected
                ) {
                    await connection.start();
                }

                if (
                    !disposed &&
                    connection.state ===
                    HubConnectionState.Connected
                ) {
                    await joinGroups();
                }

            } catch (error) {

                if (disposed) return;

                console.error(
                    "Marketplace connection failed:",
                    error
                );

                scheduleRetry();
            }
        };

        // Rejoin groups after reconnection
        connection.onreconnected(() => {

            if (disposed) return;

            void joinGroups().catch(() => {
                scheduleRetry();
            });
        });

        connection.onclose(() => {

            if (!disposed) {
                scheduleRetry();
            }
        });

        void startConnection();

        // Cleanup
        return () => {

            disposed = true;

            window.clearTimeout(retryTimer);

            connection.off("ListingChanged");
            connection.off("BidPlaced");

            connection.off("AuctionClosed");

            void connection.stop();
        };

    }, [auctionKey]);
}