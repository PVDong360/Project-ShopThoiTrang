import axios from "axios";

const API = axios.create({
    baseURL: "http://localhost:5000/api",
    headers: { "Content-Type": "application/json" },
    timeout: 10000,
});

API.interceptors.request.use((config) => {
    const token = localStorage.getItem("cst_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

const wishlistService = {
    getWishlist:    ()         => API.get("/wishlist"),
    getWishlistIds: ()         => API.get("/wishlist/ids"),
    toggle:         (id)       => API.post(`/wishlist/${id}`),
};

export default wishlistService;