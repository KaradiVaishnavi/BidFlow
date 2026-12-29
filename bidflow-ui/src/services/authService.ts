import api from "./api";

import type {
    AuthUser,
    LoginRequest,
    RegisterRequest,
    LoginResponse,
    RegisterResponse,
    LogoutResponse
} from "../types/Auth";

// Register user
export const registerUser = async (
    data: RegisterRequest
): Promise<RegisterResponse> => {

    const response = await api.post<RegisterResponse>(
        "/auth/register",
        data
    );

    return response.data;
};

// Login user
export const loginUser = async (
    data: LoginRequest
): Promise<LoginResponse> => {

    const response = await api.post<LoginResponse>(
        "/auth/login",
        data
    );

    return response.data;
};

// Restore authenticated user
export const getCurrentUser = async (): Promise<AuthUser> => {

    const response = await api.get<AuthUser>(
        "/auth/me"
    );

    return response.data;
};

// Logout user
export const logoutUser = async (): Promise<LogoutResponse> => {

    const response = await api.post<LogoutResponse>(
        "/auth/logout"
    );

    return response.data;
};