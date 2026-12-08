import axios from "axios";

export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "https://hospital-managment-system-backend-0pu8.onrender.com/";

export const getLocalDateString = (date = new Date()) =>
    date.toLocaleDateString("en-CA");

export const getErrorMessage = (err, fallback = "Something went wrong") => {
    const data = err?.response?.data;
    if (typeof data === "string" && data.trim()) {
        return data;
    }
    if (data && typeof data === "object") {
        if (typeof data.message === "string" && data.message.trim()) {
            return data.message;
        }
        if (typeof data.error === "string" && data.error.trim()) {
            return data.error;
        }
    }
    if (typeof err?.message === "string" && err.message.trim()) {
        return err.message;
    }
    return fallback;
};

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config) => {

        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;