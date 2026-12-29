import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import {
    motion,

    useReducedMotion
} from "motion/react";
import {
    Link,
    Navigate,
    useParams,
    useNavigate
} from "react-router-dom";

import {
    ArrowLeft,
    Gavel,
    Image,
    Clock3,
    IndianRupee,
    Check,
    Eye,
    ArrowRight,
    LoaderCircle,
    AlertCircle,
    TrendingUp,
    ImageOff
} from "lucide-react";

import axios from "axios";

import { useAuth } from "../hooks/useAuth";

import type { Auction } from "../types/Auction";
import { createAuction, getAuctionById, editListing } from "../services/auctionService";

import { getAuctionImage, productImages } from "../utils/auctionImages";

import { formatDateTime, parseUtcDate, formatPrice } from "../utils/formatters";

import StatCounter from "../components/StatCounter";
import "../styles/CreateAuction.css";
import "../styles/SellerStudio.css";

// Stable keys let only the incoming letters or changed words animate.
function PreviewText({ text, words = false }: { text: string; words?: boolean }) {
    const parts = words ? text.split(/(\s+)/) : Array.from(text);
    return (
        <>
            <span className="studio-sr">{text}</span>
            <span aria-hidden="true">
                {parts.map((part, i) =>
                    !part.trim() ? part : (
                        <span className="studio-ink" key={i + "-" + part}>{part}</span>
                    )
                )}
            </span>
        </>
    );
}

function FieldCheck({ done }: { done: boolean }) {
    return done ? <Check size={16} className="studio-check" aria-label="Complete" /> : null;
}

const durationOptions = [
    { label: "1 Minute", value: 1 },
    { label: "5 Minutes", value: 5 },
    { label: "15 Minutes", value: 15 },
    { label: "30 Minutes", value: 30 },
    { label: "1 Hour", value: 60 },
    { label: "6 Hours", value: 360 },
    { label: "12 Hours", value: 720 },
    { label: "1 Day", value: 1440 },
    { label: "3 Days", value: 4320 },
    { label: "7 Days", value: 10080 }
];

function CreateAuction() {
    const { id } = useParams();
    return id === undefined ? <ListingForm /> : <EditListing key={id} id={Number(id)} />;
}

function EditListing({ id }: { id: number }) {
    const { isAuthenticated, user } = useAuth();
    const [listing, setListing] = useState<Auction | null>(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        if (!isAuthenticated) return;
        let active = true;
        getAuctionById(id).then(data => {
            if (active) setListing(data);
        }).catch(() => { if (active) setFailed(true); });
        return () => { active = false; };
    }, [id, isAuthenticated]);

    if (!isAuthenticated) return <Navigate to="/login" state={{ from: "/my-auctions" }} replace />;
    if (failed || (listing && (!listing.canManage || listing.sellerId !== user?.userId))) {
        return <div className="marketplace-state">
            <h3>{failed ? "Could not load this listing." : "This listing is no longer editable."}</h3>
            <Link to="/my-auctions" className="btn-primary">My Auctions</Link>
        </div>;
    }
    if (!listing) return <div className="marketplace-state">Loading listing…</div>;
    return <ListingForm original={listing} />;
}

function ListingForm({ original }: { original?: Auction }) {
    const initialImage = original ? getAuctionImage(original.id, original.imageUrl) ?? "" : "";
    const initialDuration = original ? Math.round(
        (parseUtcDate(original.endTime).getTime() - parseUtcDate(original.startTime).getTime()) / 60000
    ) : 1440;
    const options = durationOptions.some(d => d.value === initialDuration)
        ? durationOptions : [{value: initialDuration, label: initialDuration + " minutes"}, ...durationOptions];

    const navigate = useNavigate();

    const { isAuthenticated, user } = useAuth();

    const [title, setTitle] = useState(original?.title ?? "");

    const [description, setDescription] = useState(original?.description ?? "");
    const descriptionPreview = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = descriptionPreview.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [description]);

    const [selectedImage, setSelectedImage] = useState(initialImage);

    const [startingPrice, setStartingPrice] = useState(original?.startingPrice.toString() ?? "");

    const [minimumIncrement, setMinimumIncrement] =
        useState(original?.minimumIncrement.toString() ?? "");

    const [duration, setDuration] = useState(initialDuration);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");
    const [imagePage, setImagePage] = useState(() => Math.max(0, Math.floor(productImages.findIndex(p => p.image === initialImage) / 3)));



const reduceMotion = useReducedMotion();

const imagesPerPage = 3;

const totalPages = Math.ceil(
    productImages.length / imagesPerPage
);



const changePage = (newPage: number) => {
    if (newPage < 0 || newPage >= totalPages) return;

    setImagePage(newPage);
};
    // Redirect unauthenticated users
    if (!isAuthenticated) {

        return (
            <Navigate
                to="/login"
                state={{ from: "/create-auction" }}
                replace
            />
        );
    }

    const price = Number(startingPrice) || 0;

    const increment = Number(minimumIncrement) || 0;

    const firstBid = price + increment;
    const complete = {
        title: !!title.trim(),
        description: !!description.trim(),
        image: !!selectedImage,
        price: Number.isInteger(price) && price >= 1 && price <= 100000000,
        increment: Number.isInteger(increment) && increment >= 1 && increment <= 1000000
    };
    const done = Object.values(complete).filter(Boolean).length;
    const progress = done * 20;

    const selectedDuration = options.find(
        (option) => option.value === duration
    );

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {

        event.preventDefault();

        if (loading) return;

        setError("");

        // Validate form
        if (!title.trim()) {
            setError("Please enter a product title.");
            return;
        }

        if (!description.trim()) {
            setError("Please enter a product description.");
            return;
        }

        if (!selectedImage) {
            setError("Please select a product image.");
            return;
        }

        if (
            !Number.isInteger(price) ||
            price < 1 ||
            price > 100000000
        ) {
            setError("Please enter a valid starting price.");
            return;
        }

        if (
            !Number.isInteger(increment) ||
            increment < 1 ||
            increment > 1000000
        ) {
            setError("Please enter a valid minimum increment.");
            return;
        }

        try {

            setLoading(true);

            const payload = {
                title: title.trim(),
                description: description.trim(),

                imageUrl: new URL(
                    selectedImage,
                    window.location.origin
                ).href,

                startingPrice: price,

                minimumIncrement: increment,

                durationInMinutes: duration
            };
            if (original) {
                await editListing(original, payload);
                navigate("/my-auctions", { replace: true });
                return;
            }
            const response = await createAuction(payload);

            // Redirect to newly created auction
            navigate(`/auctions/${response.id}`);

        } catch (error) {

            if (axios.isAxiosError(error)) {

                const response = error.response?.data;

                if (response?.message) {

                    setError(response.message);

                } else if (response?.errors) {

                    const messages = Object.values(
                        response.errors
                    ).flat();

                    setError(String(messages[0]));

                } else {

                    setError(
                        "Unable to save auction. Please try again."
                    );
                }

            } else {

                setError("Something went wrong.");
            }

        } finally {

            setLoading(false);
        }
    };

    return (
        <div className="create-auction-page">

            {/* Back Navigation */}

            <Link to={original ? "/my-auctions" : "/"} className="auction-back">

                <ArrowLeft size={19} />

                {original ? "My Auctions" : "Back to Auctions"}

            </Link>

            {/* Page Heading */}

            <div className="create-heading">

                <h1>{original ? "Edit Auction" : "Create Auction"}</h1>

                <p>
                    {original ? "Changes are allowed until the first bid or the auction deadline." : "List your product and start receiving bids."}
                </p>

            </div>

            <div className="studio-progress">
                <div><strong>{done === 5 ? (original ? "Ready to save" : "Ready to publish") : "Listing progress"}</strong>
                    <span>{done} of 5 details complete</span><b>{progress}%</b>
                </div>
                <div role="progressbar" aria-label="Listing progress" aria-valuenow={progress}
                     aria-valuemin={0} aria-valuemax={100}>
                    <i style={{width: progress + "%"}} />
                </div>
            </div>

            <div className="create-layout">

                {/* LEFT SIDE FORM */}

                <form
                    className="card create-form"
                    onSubmit={handleSubmit}
                >

                    {/* Product Information */}

                    <div className="create-section-title">

                        <Gavel size={23} />

                        <h2>Product Information</h2>

                    </div>

                    {/* Product Title */}

                    <div className="create-field">

                        <label htmlFor="title">
                            Product Title
                            <span>*</span> <FieldCheck done={complete.title} />
                        </label>

                        <input
                            id="title" aria-describedby="title-count"
                            type="text"
                            placeholder="e.g. Apple Watch Series 10"
                            value={title}
                            maxLength={150}
                            onChange={(event) =>
                                setTitle(event.target.value)
                            }
                            required
                        />

                        <small id="title-count" className="character-count">{title.length} / 150</small>
                    </div>

                    {/* Description */}

                    <div className="create-field">

                        <label htmlFor="description">
                            Product Description
                            <span>*</span> <FieldCheck done={complete.description} />
                        </label>

                        <textarea
                            id="description" aria-describedby="description-count"
                            placeholder="Describe the condition, features and details of your product..."
                            rows={5}
                            maxLength={1000}
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            required
                        />

                        <small id="description-count" className="character-count">
                            {description.length} / 1000
                        </small>

                    </div>

                    {/* Image Selection */}

<div className="create-field">

    <label>
        <Image size={17} />

        Select Product Image

        <span>*</span>

        <FieldCheck done={complete.image} />
    </label>

    <div className="product-carousel">

        {/* Previous button */}

        <button
            type="button"
            className="carousel-arrow"
            aria-label="Previous images"
            disabled={imagePage === 0}
            onClick={() => changePage(imagePage - 1)}
        >
            <ChevronLeft size={22} />
        </button>

       {/* Image slider */}

<div className="carousel-window">

    <motion.div
        className="carousel-track"
        animate={{
            x: `-${imagePage * 100}%`
        }}
        transition={{
            type: "tween",
            duration: reduceMotion ? 0 : 0.65,
            ease: [0.45, 0, 0.25, 1]
        }}
    >

        {Array.from(
            { length: totalPages },
            (_, pageIndex) => (

                <div
                    key={pageIndex}
                    className="carousel-slide"
                    aria-hidden={pageIndex !== imagePage}
                >

                    {productImages
                        .slice(
                            pageIndex * imagesPerPage,
                            (pageIndex + 1) * imagesPerPage
                        )
                        .map((product) => (

                            <button
                                key={product.id}
                                type="button"
                                tabIndex={
                                    pageIndex === imagePage ? 0 : -1
                                }
                                aria-pressed={
                                    selectedImage === product.image
                                }
                                className={`image-option ${
                                    selectedImage === product.image
                                        ? "selected"
                                        : ""
                                }`}
                                onClick={() =>
                                    setSelectedImage(product.image)
                                }
                            >

                                <img
                                    src={product.image}
                                    alt={product.name}
                                    draggable={false}
                                />

                                {selectedImage === product.image && (
                                    <div className="image-check">
                                        <Check size={16} />
                                    </div>
                                )}

                                <span>{product.name}</span>

                            </button>

                        ))}

                </div>

            )
        )}

    </motion.div>

</div>
        {/* Next button */}

        <button
            type="button"
            className="carousel-arrow"
            aria-label="Next images"
            disabled={imagePage === totalPages - 1}
            onClick={() => changePage(imagePage + 1)}
        >
            <ChevronRight size={22} />
        </button>

    </div>

    {/* Pagination */}

    <div className="carousel-pagination">

        {Array.from(
            { length: totalPages },
            (_, index) => (

                <button
                    key={index}
                    type="button"
                    aria-label={`Image page ${index + 1}`}
                    aria-current={
                        imagePage === index ? "page" : undefined
                    }
                    className={`carousel-dot ${
                        imagePage === index ? "active" : ""
                    }`}
                    onClick={() => changePage(index)}
                />

            )
        )}

    </div>

</div>

                    <div className="create-divider" />

                    {/* Auction Settings */}

                    <div className="create-section-title">

                        <TrendingUp size={23} />

                        <h2>Auction Settings</h2>

                    </div>

                    <div className="create-price-grid">

                        {/* Starting Price */}

                        <div className="create-field">

                            <label htmlFor="startingPrice">
                                Starting Price
                                <span>*</span> <FieldCheck done={complete.price} />
                            </label>

                            <div className="create-price-input">

                                <IndianRupee size={19} />

                                <input
                                    id="startingPrice"
                                    type="number"
                                    min={1}
                                    max={100000000}
                                    step={1}
                                    placeholder="5000"
                                    value={startingPrice}
                                    onChange={(event) =>
                                        setStartingPrice(
                                            event.target.value
                                        )
                                    }
                                    required
                                />

                            </div>

                        </div>

                        {/* Minimum Increment */}

                        <div className="create-field">

                            <label htmlFor="minimumIncrement">
                                Minimum Increment
                                <span>*</span> <FieldCheck done={complete.increment} />
                            </label>

                            <div className="create-price-input">

                                <IndianRupee size={19} />

                                <input
                                    id="minimumIncrement"
                                    type="number"
                                    min={1}
                                    max={1000000}
                                    step={1}
                                    placeholder="100"
                                    value={minimumIncrement}
                                    onChange={(event) =>
                                        setMinimumIncrement(
                                            event.target.value
                                        )
                                    }
                                    required
                                />

                            </div>

                        </div>

                    </div>

                    {/* Duration */}

                    <div className="create-field">

                        <label htmlFor="duration">

                            <Clock3 size={17} />

                            Auction Duration

                            <span>*</span>

                        </label>

                        <select
                            id="duration"
                            value={duration}
                            onChange={(event) =>
                                setDuration(Number(event.target.value))
                            }
                        >

                            {options.map((option) => (

                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>

                            ))}

                        </select>

                        <small>
                            {original ? "Total duration from " + formatDateTime(original.startTime)
                                + ". Ends " + formatDateTime(new Date(parseUtcDate(original.startTime).getTime() + duration * 60000).toISOString())
                                : "Your auction starts immediately after publishing."}
                        </small>

                    </div>

                    {/* Error Message */}

                    {error && (

                        <div
                            className="create-error"
                            role="alert"
                        >

                            <AlertCircle size={20} />

                            {error}

                        </div>

                    )}

                    {/* Submit Buttons */}

                    <div className="create-actions">

                        <Link
                            to={original ? "/my-auctions" : "/"}
                            className="btn-outline"
                        >
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                        >

                            {loading ? (

                                <>
                                    <LoaderCircle
                                        size={20}
                                        className="loading-spinner"
                                    />

                                    {original ? "Saving…" : "Creating Auction…"}
                                </>

                            ) : (

                                <>
                                    <Gavel size={20} />

                                    {original ? "Save Changes" : "Publish Auction"}

                                    <ArrowRight size={20} />
                                </>

                            )}

                        </button>

                    </div>

                </form>

                {/* RIGHT SIDE PREVIEW */}

                <div className="create-preview-column">

                    <div className="preview-heading">

                        <Eye size={21} />

                        <h2>Live Preview</h2><span className="studio-live">Draft</span>

                    </div>

                    <div className="card create-preview-card">

                        <div className="create-preview-image">

                            {selectedImage ? (

                                <img
                                    key={selectedImage} src={selectedImage}
                                    alt={title || "Product preview"}
                                />

                            ) : (

                                <div className="preview-placeholder">

                                    <ImageOff size={48} />

                                    <p>Select a product image</p>

                                </div>

                            )}

                            <div className="preview-duration">

                                <Clock3 size={16} />

                                {selectedDuration?.label}

                            </div>

                        </div>

                        <div className="preview-content">

                            <h3 className="studio-title">
                                {complete.title ? <PreviewText text={title.trim()} /> : "Your product title"}
                            </h3>
                            <div ref={descriptionPreview} className="studio-description">
                                {complete.description ? <PreviewText text={description} words />
                                    : "Your description will appear here as you type."}
                            </div>

                            <p>Starting Price</p>

                            <h2><StatCounter>{formatPrice(price)}</StatCounter></h2>

                        </div>

                    </div>

                    {/* Auction Summary */}

                    <div className="card create-summary">

                        <h3>Auction Summary</h3>

                        <div className="summary-row">

                            <span>Seller</span>

                            <strong>{user?.name}</strong>

                        </div>

                        <div className="summary-row">

                            <span>Starting Price</span>

                            <strong>{formatPrice(price)}</strong>

                        </div>

                        <div className="summary-row">

                            <span>Minimum Increment</span>

                            <strong>{formatPrice(increment)}</strong>

                        </div>

                        <div className="summary-row">

                            <span>Duration</span>

                            <strong>{selectedDuration?.label}</strong>

                        </div>

                        <div className="summary-first-bid">

                            <span>Minimum First Bid</span>

                            <strong><StatCounter>{formatPrice(firstBid)}</StatCounter></strong>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default CreateAuction;
