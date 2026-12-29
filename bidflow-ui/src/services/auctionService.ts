import api from "./api";

import type {
    Auction,
    CreateAuctionRequest,
    CreateAuctionResponse
} from "../types/Auction";
import type { Bid } from "../types/Bid";

// Get all auctions
export const getAllAuctions = async (): Promise<Auction[]> => {

    const response = await api.get<Auction[]>("/auctions");

    return response.data;
};

// Get auction by ID
export const getAuctionById = async (
    id: number
): Promise<Auction> => {

    const response = await api.get<Auction>(
        `/auctions/${id}`
    );

    return response.data;
};

// Get bid history
export const getBidHistory = async (
    auctionId: number
): Promise<Bid[]> => {

    const response = await api.get<Bid[]>(
        `/auctions/${auctionId}/bids`
    );

    return response.data;
};

// Place a bid
export const placeBid = async (
    auctionId: number,
    amount: number
) => {

    const response = await api.post(
        `/auctions/${auctionId}/bids`,
        { amount }
    );

    return response.data;
};

// Create a new auction
export const createAuction = async (
    data: CreateAuctionRequest
): Promise<CreateAuctionResponse> => {

    const response = await api.post<CreateAuctionResponse>(
        "/auctions",
        data
    );

    return response.data;
};

// Get logged-in user's auctions
export const getMyAuctions = async (): Promise<Auction[]> => {

    const response = await api.get<Auction[]>(
        "/auctions/my-auctions"
    );

    return response.data;
};
export async function editListing(auction: Auction, changes: CreateAuctionRequest) {
    await api.put('/auctions/' + auction.id, changes, { params: { version: auction.version } });
}

export async function cancelListing(auction: Auction) {
    await api.post('/auctions/' + auction.id + '/cancel', null, { params: { version: auction.version } });
}
