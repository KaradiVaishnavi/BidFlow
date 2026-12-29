export interface LoginRequest {
    email: string;
    password: string;
}

export interface RegisterRequest {
    name: string;
    email: string;
    password: string;
}

export interface AuthUser {
    userId: number;
    name: string;
    email: string;
}

export interface LoginResponse extends AuthUser {
    message: string;
}

export interface RegisterResponse extends AuthUser {
    message: string;
}

export interface LogoutResponse {
    message: string;
}