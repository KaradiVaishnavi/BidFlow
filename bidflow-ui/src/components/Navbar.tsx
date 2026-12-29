import { useEffect, useRef, useState } from "react";
import {
    Link,
    NavLink,
    useNavigate
} from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import {
    Gavel,
    Sun,
    Moon,
    Plus,
    Menu,
    X,
    User,
    LogOut,
    LayoutDashboard,
    ChevronDown
} from "lucide-react";

import { useTheme } from "../hooks/useTheme";
import "../styles/Navbar.css";

function Navbar() {

    const { theme, toggleTheme } = useTheme();

    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const [isProfileOpen, setIsProfileOpen] = useState(false);

    const profileRef = useRef<HTMLDivElement>(null);

    const { user, isAuthenticated, logout } = useAuth();

const navigate = useNavigate();

const initials = user?.name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

    useEffect(() => {

        const handleOutsideClick = (event: MouseEvent) => {

            if (
                profileRef.current &&
                !profileRef.current.contains(event.target as Node)
            ) {
                setIsProfileOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsProfileOpen(false);
                setIsMenuOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };

    }, []);

    const closeMenus = () => {
        setIsMenuOpen(false);
        setIsProfileOpen(false);
    };

    return (
        <header className="navbar">

            <div className="container navbar-container">

                {/* Logo */}
                <Link
                    to="/"
                    className="navbar-logo"
                    onClick={closeMenus}
                >
                    <Gavel
                        size={32}
                        strokeWidth={2.3}
                        className="navbar-logo-icon"
                    />

                    <span>BidFlow</span>
                </Link>

                {/* Navigation Links */}
                <nav
                    id="main-navigation"
                    className={`navbar-links ${
                        isMenuOpen ? "menu-open" : ""
                    }`}
                >
                    <NavLink
                        to="/"
                        end
                        className="nav-link"
                        onClick={closeMenus}
                    >
                        Explore
                    </NavLink>

                    <NavLink
                        to="/my-auctions"
                        className="nav-link"
                        onClick={closeMenus}
                    >
                        My Auctions
                    </NavLink>

                    <Link
                        to="/create-auction"
                        className="mobile-create-btn"
                        onClick={closeMenus}
                    >
                        <Plus size={18} />
                        Create Auction
                    </Link>
                </nav>

                {/* Right Side Actions */}
                <div className="navbar-actions">

                    <Link
                        to="/create-auction"
                        className="btn-outline create-auction-btn"
                        onClick={closeMenus}
                    >
                        <Plus size={19} />
                        Create Auction
                    </Link>

                    {/* Theme Toggle */}
                    <button
                        className="theme-toggle"
                        onClick={toggleTheme}
                        aria-label="Toggle theme"
                        title={
                            theme === "dark"
                                ? "Switch to light mode"
                                : "Switch to dark mode"
                        }
                    >
                        {theme === "dark" ? (
                            <Sun size={21} />
                        ) : (
                            <Moon size={21} />
                        )}
                    </button>

                    {/* User Profile */}

{isAuthenticated && user ? (

    <div
        className="profile-container"
        ref={profileRef}
    >

        <button
            className="profile-button"
            aria-label="User menu"
            aria-expanded={isProfileOpen}
            onClick={() => {
                setIsProfileOpen(!isProfileOpen);
                setIsMenuOpen(false);
            }}
        >

            <div className="profile-avatar">
                {initials}
            </div>

            <ChevronDown
                size={15}
                className={
                    isProfileOpen
                        ? "profile-arrow rotate"
                        : "profile-arrow"
                }
            />

        </button>

        {isProfileOpen && (

            <div className="profile-dropdown">

                <div className="profile-info">

                    <User size={20} />

                    <div>
                        <h4>{user.name}</h4>
                        <p>{user.email}</p>
                    </div>

                </div>

                <div className="dropdown-divider" />

                <Link
                    to="/my-auctions"
                    className="dropdown-item"
                    onClick={closeMenus}
                >
                    <LayoutDashboard size={17} />
                    My Auctions
                </Link>

                <Link
                    to="/create-auction"
                    className="dropdown-item"
                    onClick={closeMenus}
                >
                    <Plus size={17} />
                    Create Auction
                </Link>

                <div className="dropdown-divider" />

                <button
    className="dropdown-item logout-item"
    onClick={async () => {

        try {

            await logout();

            closeMenus();

            navigate("/", {
                replace: true
            });

        } catch {

            window.alert(
                "Logout failed. Please try again."
            );
        }
    }}
>
    <LogOut size={17} />

    Logout
</button>

            </div>
        )}

    </div>

) : (

    <Link
        to="/login"
        className="btn-primary navbar-login"
        onClick={closeMenus}
    >
        Sign In
    </Link>

)}

                    {/* Mobile Menu */}
                    <button
                        className="mobile-menu-button"
                        aria-label="Toggle navigation"
                        aria-expanded={isMenuOpen}
                        aria-controls="main-navigation"
                        onClick={() => {
                            setIsMenuOpen(!isMenuOpen);
                            setIsProfileOpen(false);
                        }}
                    >
                        {isMenuOpen ? (
                            <X size={25} />
                        ) : (
                            <Menu size={25} />
                        )}
                    </button>

                </div>

            </div>

        </header>
    );
}

export default Navbar;