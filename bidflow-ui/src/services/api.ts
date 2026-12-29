import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:5251/api",

    timeout: 10000,

    // Allow browser to send and receive cookies
    withCredentials: true,

    headers: {
        "Content-Type": "application/json"
    }
});

export default api;