import { useState } from "react";
import type { FormEvent } from "react";

import {
    Link,
    useNavigate,
    useLocation
} from "react-router-dom";

import {
    Gavel,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    UserRound,
    ArrowRight,
    ArrowLeft,
    LoaderCircle,
    CircleAlert,
    Sun,
    Moon
} from "lucide-react";

import axios from "axios";

import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

import watchImage from "../assets/watch-banner.png";

import "../styles/AuthPage.css";

function AuthPage() {

    const navigate = useNavigate();
    const location = useLocation();

    const { login, register } = useAuth();
    const { theme, toggleTheme } = useTheme();

    const isLogin = location.pathname === "/login";

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {

        event.preventDefault();

        if (loading) return;

        setError("");
        setSuccess("");

        if (!isLogin && !name.trim()) {
            setError("Please enter your full name.");
            return;
        }

        if (!email.trim()) {
            setError("Please enter your email address.");
            return;
        }

        if (!password) {
            setError("Please enter your password.");
            return;
        }

        if (!isLogin && password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        try {

            setLoading(true);

            if (isLogin) {

                await login({
                    email: email.trim(),
                    password
                });

                const redirectPath = location.state?.from;

                const destination =
    typeof redirectPath === "string" &&
    (
        /^\/auctions\/\d+$/.test(redirectPath) ||
        redirectPath === "/create-auction" ||
        redirectPath === "/my-auctions"
    )
        ? redirectPath
        : "/";

                navigate(destination, { replace: true });

            } else {

                await register({
                    name: name.trim(),
                    email: email.trim(),
                    password
                });

                setSuccess(
                    "Account created successfully. You can now sign in."
                );

                setName("");
                setPassword("");
                setShowPassword(false);
            }

        } catch (error) {

            if (axios.isAxiosError(error)) {

                const response = error.response?.data;

                if (response?.message) {

                    setError(response.message);

                } else if (response?.errors) {

                    const validationErrors = Object.values(
                        response.errors
                    ).flat();

                    setError(String(validationErrors[0]));

                } else {

                    setError(
                        "Unable to connect to the server. Please try again."
                    );
                }

            } else {

                setError("Something went wrong. Please try again.");
            }

        } finally {

            setLoading(false);
        }
    };

    return (
        <div className="auth-page">

            {/* LEFT SIDE */}
            <div className="auth-visual">

                <img
                    src={watchImage}
                    alt=""
                    className="auth-background-image"
                />

                <div className="auth-overlay"></div>

                <Link to="/" className="auth-brand">

                    <Gavel size={36} />

                    <span>BidFlow</span>

                </Link>

                <div className="auth-visual-content">

                    <span className="auth-eyebrow">
                        PREMIUM AUCTION MARKETPLACE
                    </span>

                    <h1>
                        Discover.
                        <br />
                        Bid.
                        <br />
                        <span>Win.</span>
                    </h1>

                    <p>
                        Discover exceptional products and
                        experience the excitement of real-time bidding.
                    </p>

                </div>

            </div>

            {/* RIGHT SIDE */}
            <div className="auth-form-section">

                <div className="auth-topbar">

                    <Link to="/" className="auth-back">

                        <ArrowLeft size={18} />

                        Back to auctions

                    </Link>

                    <button
                        className="theme-toggle"
                        onClick={toggleTheme}
                        aria-label="Toggle theme"
                    >
                        {theme === "dark" ? (
                            <Sun size={22} />
                        ) : (
                            <Moon size={22} />
                        )}
                    </button>

                </div>

                <div className="auth-form-container">

                    <Link to="/" className="auth-mobile-brand">

                        <Gavel size={32} />

                        BidFlow

                    </Link>

                    <div className="auth-heading">

                        <h2>
                            {isLogin
                                ? "Welcome back"
                                : "Create your account"}
                        </h2>

                        <p>
                            {isLogin
                                ? "Sign in to continue your bidding journey."
                                : "Join BidFlow and start bidding today."}
                        </p>

                    </div>

                    {/* Error Message */}
                    {error && (
                        <div
                            className="auth-message auth-error"
                            role="alert"
                        >
                            <CircleAlert size={19} />

                            {error}
                        </div>
                    )}

                    {/* Success Message */}
                    {success && (
                        <div
                            className="auth-message auth-success"
                            role="status"
                        >
                            {success}
                        </div>
                    )}

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >

                        {/* Name */}
                        {!isLogin && (

                            <div className="auth-field">

                                <label htmlFor="name">
                                    Full Name
                                </label>

                                <div className="auth-input">

                                    <UserRound size={20} />

                                    <input
                                        id="name"
                                        type="text"
                                        placeholder="Enter your full name"
                                        value={name}
                                        maxLength={100}
                                        autoComplete="name"
                                        onChange={(event) =>
                                            setName(event.target.value)
                                        }
                                        required
                                    />

                                </div>

                            </div>

                        )}

                        {/* Email */}
                        <div className="auth-field">

                            <label htmlFor="email">
                                Email Address
                            </label>

                            <div className="auth-input">

                                <Mail size={20} />

                                <input
                                    id="email"
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    autoComplete="email"
                                    onChange={(event) =>
                                        setEmail(event.target.value)
                                    }
                                    required
                                />

                            </div>

                        </div>

                        {/* Password */}
                        <div className="auth-field">

                            <label htmlFor="password">
                                Password
                            </label>

                            <div className="auth-input">

                                <LockKeyhole size={20} />

                                <input
                                    id="password"
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    placeholder="Enter your password"
                                    value={password}
                                    autoComplete={
                                        isLogin
                                            ? "current-password"
                                            : "new-password"
                                    }
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff size={20} />
                                    ) : (
                                        <Eye size={20} />
                                    )}
                                </button>

                            </div>

                            {!isLogin && (
                                <span className="password-hint">
                                    Minimum 8 characters
                                </span>
                            )}

                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            className="btn-primary auth-submit"
                            disabled={loading}
                        >

                            {loading ? (
                                <>
                                    <LoaderCircle
                                        size={21}
                                        className="loading-spinner"
                                    />

                                    {isLogin
                                        ? "Signing in..."
                                        : "Creating account..."}
                                </>
                            ) : (
                                <>
                                    {isLogin
                                        ? "Sign In"
                                        : "Create Account"}

                                    <ArrowRight size={21} />
                                </>
                            )}

                        </button>

                    </form>

                    {/* Switch Authentication Mode */}
                    <div className="auth-switch">

                        {isLogin
                            ? "Don't have an account?"
                            : "Already have an account?"}

                        <Link
                            to={isLogin ? "/register" : "/login"}
                            state={location.state}
                        >
                            {isLogin ? "Sign Up" : "Sign In"}
                        </Link>

                    </div>

                </div>

            </div>

        </div>
    );
}

export default AuthPage;