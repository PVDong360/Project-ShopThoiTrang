import axios from "axios";

const API = axios.create({
    baseURL: "http://localhost:5000/api",
    headers: { "Content-Type": "application/json" },
    timeout: 15000,
});

// Tự động gắn token vào mỗi request
API.interceptors.request.use((config) => {
    const token = localStorage.getItem("cst_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

const orderService = {
    buyNow: (data) => API.post("/orders/buy-now", data),
    rentItem: (data) => API.post("/orders/rent", data),
    getMyOrders: () => API.get("/orders/my"),
    getOrderById: (id) => API.get(`/orders/${id}`),
};

export default orderService;