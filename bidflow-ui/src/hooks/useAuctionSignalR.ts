import { useEffect, useRef, useState } from "react";

import {
    HubConnectionBuilder,
    HubConnectionState,
    LogLevel
} from "@microsoft/signalr";

interface BidPlacedEvent {
    auctionId: number;
    bidId: number;
    userId: number;
    amount: number;
    currentPrice: number;
    minimumNextBid: number;
    createdAt: string;
    version: number;
}

interface AuctionClosedEvent {
    auctionId: number;
    winnerId: number | null;
    winnerName: string | null;
    winningAmount: number | null;
    finalizedAt: string;
    version: number;
}

type ListingChange = { auctionId: number; version: number; cancelledAt: string | null };

interface AuctionSignalRProps {
    auctionId: number;
    onBidPlaced: (data: BidPlacedEvent) => void;
    onAuctionClosed: (data: AuctionClosedEvent) => void;
    onListingChanged: (event: ListingChange) => void;
    onConnected: () => void;
}

export function useAuctionSignalR({
    auctionId,
    onBidPlaced,
    onListingChanged,
    onAuctionClosed,
    onConnected
}: AuctionSignalRProps) {

    const [isConnected, setIsConnected] = useState(false);

    const listingHandler = useRef(onListingChanged);
    const bidHandler = useRef(onBidPlaced);
    const closedHandler = useRef(onAuctionClosed);
    const connectedHandler = useRef(onConnected);

    // Keep event handlers updated
    useEffect(() => {

        listingHandler.current = onListingChanged;
        bidHandler.current = onBidPlaced;
        closedHandler.current = onAuctionClosed;
        connectedHandler.current = onConnected;

    }, [onBidPlaced, onAuctionClosed, onConnected, onListingChanged]);

    useEffect(() => {

        if (!Number.isInteger(auctionId) || auctionId <= 0) {
            return;
        }

        let disposed = false;

        let retryTimer: number | undefined;

        // Create SignalR connection
        const connection = new HubConnectionBuilder()
            .withUrl("http://localhost:5251/auctionHub")
            .withAutomaticReconnect([0, 2000, 5000, 10000])
            .configureLogging(LogLevel.Warning)
            .build();

        connection.on("ListingChanged", (event: ListingChange) => {
            if (!disposed && event.auctionId === auctionId) listingHandler.current(event);
        });

        // Subscribe to new bid events
        connection.on(
            "BidPlaced",
            (data: BidPlacedEvent) => {

                if (!disposed && data.auctionId === auctionId) {
                    bidHandler.current(data);
                }
            }
        );

        // Subscribe to auction closure events
        connection.on(
            "AuctionClosed",
            (data: AuctionClosedEvent) => {

                if (!disposed && data.auctionId === auctionId) {
                    closedHandler.current(data);
                }
            }
        );

        // Join the auction group
        const joinAuction = async () => {

            await connection.invoke(
                "JoinAuction",
                auctionId
            );

            if (disposed) return;

            setIsConnected(true);

            connectedHandler.current();

            console.log(
                `Joined auction-${auctionId}`
            );
        };

        // Retry failed connections
        const scheduleRetry = () => {

            if (disposed) return;

            window.clearTimeout(retryTimer);

            retryTimer = window.setTimeout(() => {
                void startConnection();
            }, 5000);
        };

        // Establish connection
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
                    await joinAuction();
                }

            } catch (error) {

                if (disposed) return;

                console.error(
                    "SignalR connection failed:",
                    error
                );

                setIsConnected(false);

                scheduleRetry();
            }
        };

        // Connection temporarily lost
        connection.onreconnecting(() => {

            if (disposed) return;

            setIsConnected(false);

            console.log("SignalR reconnecting...");
        });

        // Rejoin group after reconnection
        connection.onreconnected(async () => {

            if (disposed) return;

            try {

                await joinAuction();

            } catch (error) {

                if (disposed) return;

                console.error(
                    "Unable to rejoin auction group:",
                    error
                );

                setIsConnected(false);

                scheduleRetry();
            }
        });

        // Connection completely closed
        connection.onclose(() => {

            if (disposed) return;

            setIsConnected(false);

            scheduleRetry();
        });

        void startConnection();

        // Cleanup when leaving auction page
        return () => {

            disposed = true;

            window.clearTimeout(retryTimer);

            connection.off("ListingChanged");
            connection.off("BidPlaced");
            connection.off("AuctionClosed");

            void connection.stop();
        };

    }, [auctionId]);

    return { isConnected };
}