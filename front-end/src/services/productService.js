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

const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const productService = {
    // Danh mục 
    getCategories:    ()     => API.get("/categories"),
    getCategoryById:  (id)   => API.get(`/categories/${id}`),
    getSubcategories: (params = {}) => API.get("/subcategories", { params }),
    getProducts:       (params = {}) => API.get("/products", { params }),
    getProductById:    (id)          => API.get(`/products/${id}`),
    getProductsBySeller: (sellerId, params = {}) =>
        API.get(`/products/seller/${sellerId}`, { params }),
    getImageUrl: (imagePath) => {
        if (!imagePath) return null;
        if (imagePath.startsWith("http")) return imagePath;
        return `${BASE_URL}${imagePath}`;
    },
};

export default productService;