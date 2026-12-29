export const productImages = [
    {
        id: 1,
        name: "Smart Watch",
        image: "/images/watch-banner.png"
    },
    {
        id: 2,
        name: "Headphones",
        image: "/images/headphones.png"
    },
    {
        id: 3,
        name: "Laptop",
        image: "/images/macbook.png"
    }
];

// Support our existing auction records
const existingAuctionImages: Record<number, string> = {
    1: "/images/watch-banner.png",
    2: "/images/headphones.png",
    3: "/images/macbook.png"
};

export const getAuctionImage = (
    auctionId: number,
    imageUrl?: string
): string | undefined => {

    if (imageUrl) {

        try {

            const url = new URL(
                imageUrl,
                window.location.origin
            );

            const matchedImage = productImages.find(
                (product) => product.image === url.pathname
            );

            if (matchedImage) {
                return matchedImage.image;
            }

        } catch {
            // Use the existing auction image below
        }
    }

    return existingAuctionImages[auctionId];
};