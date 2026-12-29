import { lazy, Suspense } from "react";

import {
    Routes,
    Route,
    useLocation
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import AuctionDetails from "./pages/AuctionDetails";

import "./App.css";
import "./styles/BidFlowMotion.css";
// Lazy-loaded pages
const AuthPage = lazy(() =>
    import("./pages/AuthPage")
);

const CreateAuction = lazy(() =>
    import("./pages/CreateAuction")
);

const MyAuctions = lazy(() =>
    import("./pages/MyAuctions")
);

function App() {

    const location = useLocation();

    const isAuthPage =
        location.pathname === "/login" ||
        location.pathname === "/register";

    return (
        <>
            {!isAuthPage && <Navbar />}

            <main className={isAuthPage ? "" : "container"}>

                <Suspense
                    fallback={
                        <div className="marketplace-state">
                            <p>Loading...</p>
                        </div>
                    }
                >
                    <Routes>

                        <Route
                            path="/"
                            element={<Home />}
                        />

                        <Route
                            path="/auctions/:id"
                            element={<AuctionDetails />}
                        />

                        <Route
                            path="/login"
                            element={<AuthPage key="login" />}
                        />

                        <Route
                            path="/register"
                            element={<AuthPage key="register" />}
                        />

                        <Route
                            path="/create-auction"
                            element={<CreateAuction />}
                        />

                        <Route
                            path="/auctions/:id/edit"
                            element={<CreateAuction />}
                        />

                        <Route
                            path="/my-auctions"
                            element={<MyAuctions />}
                        />

                    </Routes>
                </Suspense>

            </main>
        </>
    );
}

export default App;