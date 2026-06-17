import { useState } from "react";
import authService  from "../services/authService";

export function useGoogleAuth() {
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState("");
    const handleGoogleSuccess = async (response) => {
        setLoading(true);
        setError("");
        try {
            const res = await authService.googleAuth(response.credential);
            const { token, user } = res.data.data;

            localStorage.setItem("cst_token", token);
            localStorage.setItem("cst_user",  JSON.stringify(user));

            // Force reload để App.js nhận token mới
            window.location.href = "/";

        } catch (err) {
            const msg = err.response?.data?.message || "Đăng nhập Google thất bại. Thử lại nhé!";
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleError = () => {
        setError("Không thể kết nối với Google. Vui lòng thử lại.");
    };

    return { handleGoogleSuccess, handleGoogleError, loading, error };
}
