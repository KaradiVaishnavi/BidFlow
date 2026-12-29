export interface Auction {
    id: number;
    title: string;
    description: string;
    imageUrl: string;
    startingPrice: number;
    currentPrice: number;
    minimumIncrement: number;
    startTime: string;
    endTime: string;
    sellerId: number;
    sellerName?: string;
    winnerId?: number | null;
    winnerName?: string | null;
    winningAmount?: number | null;
    minimumNextBid?: number | null;
    finalizedAt?: string | null;
    status: "Live" | "Closed" | "Upcoming" | "Cancelled";
    version: number;
    canManage?: boolean;
    cancelledAt?: string | null;
}

export interface CreateAuctionRequest {
    title: string;
    description: string;
    imageUrl?: string;
    startingPrice: number;
    minimumIncrement: number;
    durationInMinutes: number;
}

export interface CreateAuctionResponse {
    message: string;
    id: number;
    title: string;
    startingPrice: number;
    currentPrice: number;
    minimumIncrement: number;
    startTime: string;
    endTime: string;
    sellerId: number;
}