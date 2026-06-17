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

const sellerService = {
    getStats:      ()       => API.get("/seller/stats"),
    getProducts:   (page=1) => API.get(`/seller/products?page=${page}&limit=12`),
    createProduct: (data)   => API.post("/seller/products", data),
    deleteProduct: (id)     => API.delete(`/seller/products/${id}`),
    updateProduct: (id, data) => API.put(`/seller/products/${id}`, data),

    // Upload Cloudinary
    uploadImage: (formData, type = "products") =>
        API.post(`/upload?type=${type}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        }),

    // Lấy subcategories
    getSubcategories: () => API.get("/subcategories"),
};

export default sellerService;