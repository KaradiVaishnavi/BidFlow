// Keep the original assets and legacy auction ID mapping in the adjacent module.
import {
    productImages as originals,
    getAuctionImage as originalImage
} from "./auctionImagesOriginal";

export * from "./auctionImagesOriginal";

const additions = [
    ["camera", "Mirrorless Camera"],
    ["duffel", "Leather Duffel"],
    ["phone", "Smartphone"],
    ["earbuds", "Wireless Earbuds"],
    ["handbag", "Emerald Handbag"],
    ["runners", "Running Shoes"],
    ["aviators", "Aviators"],
    ["speaker", "Bluetooth Speaker"],
    ["perfume", "Amber Perfume"]
].map(([slug, name]) => ({
    id: "studio-" + slug,
    name,
    image: "/images/studio/" + slug + ".webp"
}));

export const productImages = [...originals, ...additions];

export function getAuctionImage(id: number, imageUrl?: string | null) {
    if (imageUrl) {
        try {
            const path = new URL(imageUrl, "https://local.invalid").pathname;
            const match = additions.find(item => item.image === path);
            if (match) return match.image;
        } catch {
            // Leave malformed or legacy values to the original resolver.
        }
    }
    return originalImage(id, imageUrl ?? "");
}
