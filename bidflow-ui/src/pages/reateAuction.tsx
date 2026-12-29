import { useState } from "react";
import type { FormEvent } from "react";

import {
    Link,
    Navigate,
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

import { createAuction } from "../services/auctionService";

import { productImages } from "../utils/auctionImages";

import { formatPrice } from "../utils/formatters";

import "../styles/CreateAuction.css";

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

    const navigate = useNavigate();

    const { isAuthenticated, user } = useAuth();

    const [title, setTitle] = useState("");

    const [description, setDescription] = useState("");

    const [selectedImage, setSelectedImage] = useState("");

    const [startingPrice, setStartingPrice] = useState("");

    const [minimumIncrement, setMinimumIncrement] =
        useState("");

    const [duration, setDuration] = useState(1440);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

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

    const selectedDuration = durationOptions.find(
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

            const response = await createAuction({
                title: title.trim(),
                description: description.trim(),

                imageUrl: new URL(
                    selectedImage,
                    window.location.origin
                ).href,

                startingPrice: price,

                minimumIncrement: increment,

                durationInMinutes: duration
            });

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
                        "Unable to create auction. Please try again."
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

            <Link to="/" className="auction-back">

                <ArrowLeft size={19} />

                Back to Auctions

            </Link>

            {/* Page Heading */}

            <div className="create-heading">

                <h1>Create Auction</h1>

                <p>
                    List your product and start receiving bids.
                </p>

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
                            <span>*</span>
                        </label>

                        <input
                            id="title"
                            type="text"
                            placeholder="e.g. Apple Watch Series 10"
                            value={title}
                            maxLength={150}
                            onChange={(event) =>
                                setTitle(event.target.value)
                            }
                            required
                        />

                    </div>

                    {/* Description */}

                    <div className="create-field">

                        <label htmlFor="description">
                            Product Description
                            <span>*</span>
                        </label>

                        <textarea
                            id="description"
                            placeholder="Describe the condition, features and details of your product..."
                            rows={5}
                            maxLength={1000}
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            required
                        />

                        <small className="character-count">
                            {description.length} / 1000
                        </small>

                    </div>

                    {/* Image Selection */}

                    <div className="create-field">

                        <label>

                            <Image size={17} />

                            Select Product Image

                            <span>*</span>

                        </label>

                        <div className="image-selection-grid">

                            {productImages.map((product) => (

                                <button
                                    key={product.id}
                                    type="button"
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
                                <span>*</span>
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
                                <span>*</span>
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

                            {durationOptions.map((option) => (

                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>

                            ))}

                        </select>

                        <small>
                            Your auction starts immediately after publishing.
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
                            to="/"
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

                                    Creating Auction...
                                </>

                            ) : (

                                <>
                                    <Gavel size={20} />

                                    Publish Auction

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

                        <h2>Live Preview</h2>

                    </div>

                    <div className="card create-preview-card">

                        <div className="create-preview-image">

                            {selectedImage ? (

                                <img
                                    src={selectedImage}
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

                            <h3>
                                {title.trim() || "Your Product Title"}
                            </h3>

                            <p>Starting Price</p>

                            <h2>{formatPrice(price)}</h2>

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

                            <strong>{formatPrice(firstBid)}</strong>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default CreateAuction;