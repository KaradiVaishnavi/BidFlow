import {
    useState,
    useEffect,
    useCallback,
    useRef,
    type ReactNode
} from "react";

import axios from "axios";

import { AuthContext } from "./AuthContext";

import {
    loginUser,
    registerUser,
    getCurrentUser,
    logoutUser
} from "../services/authService";

import api from "../services/api";

import type {
    AuthUser,
    LoginRequest,
    RegisterRequest
} from "../types/Auth";

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {

    const [user, setUser] = useState<AuthUser | null>(null);

    const [isLoading, setIsLoading] = useState(true);

    const [sessionError, setSessionError] = useState(false);

    const [retryCount, setRetryCount] = useState(0);

    const sessionVersion = useRef(0);

    // Restore session when application loads
    useEffect(() => {

        let active = true;

        const restoreSession = async () => {

            try {

                setIsLoading(true);
                setSessionError(false);

                const currentUser = await getCurrentUser();

                if (active) {
                    setUser(currentUser);
                }

            } catch (error) {

                if (!active) return;

                if (
                    axios.isAxiosError(error) &&
                    error.response?.status === 401
                ) {
                    setUser(null);
                } else {
                    setSessionError(true);
                }

            } finally {

                if (active) {
                    setIsLoading(false);
                }
            }
        };

        void restoreSession();

        return () => {
            active = false;
        };

    }, [retryCount]);

    // Login
    const login = async (data: LoginRequest) => {

        const response = await loginUser(data);

        sessionVersion.current++;

        setUser({
            userId: response.userId,
            name: response.name,
            email: response.email
        });
    };

    // Registration
    const register = async (data: RegisterRequest) => {

        await registerUser(data);
    };

    // Logout
    const logout = useCallback(async () => {

        await logoutUser();

        sessionVersion.current++;

        setUser(null);

    }, []);

    // Handle expired sessions
    useEffect(() => {

        const requestVersions = new WeakMap<object, number>();

        const requestInterceptor =
            api.interceptors.request.use((config) => {

                requestVersions.set(
                    config,
                    sessionVersion.current
                );

                return config;
            });

        const responseInterceptor =
            api.interceptors.response.use(

                (response) => response,

                (error) => {

                    if (
                        error.response?.status === 401 &&
                        error.config &&
                        error.config.url !== "/auth/login" &&
                        error.config.url !== "/auth/me" &&
                        requestVersions.get(error.config) ===
                            sessionVersion.current
                    ) {
                        setUser(null);
                    }

                    return Promise.reject(error);
                }
            );

        return () => {

            api.interceptors.request.eject(
                requestInterceptor
            );

            api.interceptors.response.eject(
                responseInterceptor
            );
        };

    }, []);

    // Display loading screen during session restoration
    if (isLoading) {

        return (
            <div className="session-loading">

                <div className="session-spinner"></div>

                <p>Loading BidFlow...</p>

            </div>
        );
    }

    // Handle backend connectivity problems
    if (sessionError) {

        return (
            <div className="session-loading">

                <p>Unable to connect to BidFlow.</p>

                <button
                    className="btn-primary"
                    onClick={() =>
                        setRetryCount((previous) => previous + 1)
                    }
                >
                    Retry
                </button>

            </div>
        );
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: user !== null,
                isLoading,
                login,
                register,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}