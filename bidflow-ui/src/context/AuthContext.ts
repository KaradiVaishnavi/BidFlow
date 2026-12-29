import { createContext } from "react";

import type {
    AuthUser,
    LoginRequest,
    RegisterRequest
} from "../types/Auth";

export interface AuthContextType {

    user: AuthUser | null;

    isAuthenticated: boolean;

    isLoading: boolean;

    login: (data: LoginRequest) => Promise<void>;

    register: (data: RegisterRequest) => Promise<void>;

    logout: () => Promise<void>;
}

export const AuthContext =
    createContext<AuthContextType | undefined>(undefined);