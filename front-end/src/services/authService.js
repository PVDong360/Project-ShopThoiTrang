import axios from "axios";

const API = axios.create({
    baseURL: "http://localhost:5000/api",
    headers: { "Content-Type": "application/json" },
    timeout: 10000
});

API.interceptors.request.use((config) => {
    const token = localStorage.getItem("cst_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

const authService = {
    //  Google OAuth 
    googleAuth:      (credential) => API.post("/auth/google",       { credential }),
    googleTokenAuth: (userInfo)   => API.post("/auth/google-token", userInfo),

    //  Facebook OAuth 
    facebookAuth: (accessToken) => API.post("/auth/facebook", { accessToken }),

    //  Email / Password 
    register:      (data)        => API.post("/auth/register",   data),
    verifyOTP:     (userId, otp) => API.post("/auth/verify-otp", { userId, otp }),
    resendOTP:     (userId, otp_code) => API.post("/auth/resend-otp", { userId, otp_code }),
    login:         (data)        => API.post("/auth/login",      data),
    getMe:         ()            => API.get("/auth/me"),
    updateProfile: (data)        => API.put("/auth/me",          data),

    //  Avatar (multipart/form-data) 
    updateAvatar: (formData) => API.patch("/auth/me/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    }),

    //  Đổi mật khẩu ─
    changePassword: (data) => API.put("/auth/me/password", data),

    //  Chuyển vai trò sang Người bán ─
    switchToSeller: () => API.post("/auth/me/switch-to-seller"),
};

export default authService;

// Gọi sau login / updateProfile / updateAvatar
export const saveUser = (userData) => {
    localStorage.setItem("cst_user", JSON.stringify(userData));
    window.dispatchEvent(new Event("cst_user_updated"));
};