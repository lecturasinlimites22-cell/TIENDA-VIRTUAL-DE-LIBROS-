const API_URL = (
    import.meta.env.VITE_API_BASE ||
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");

export const API_BASE = API_URL;
export default API_BASE;
