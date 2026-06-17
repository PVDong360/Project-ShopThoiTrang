import { useState } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../services/authService";

export function useLogin() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState("");

    const login = async ({ email, password }) => {
        if (!email || !password) {
            setError("Vui lòng nhập email và mật khẩu.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const res = await authService.login({ email, password });

            // Debug
            console.log(" Login response:", res.data);

            const { token, user } = res.data.data;

            // Lưu 
            localStorage.setItem("cst_token", token);
            localStorage.setItem("cst_user",  JSON.stringify(user));

            // Dùng window.location để force reload
            window.location.href = "/";

        } catch (err) {
            const data = err.response?.data;
            console.error(" Login error:", data);

            if (data?.data?.needVerify) {
                navigate("/register");
                return;
            }
            setError(data?.message || "Đăng nhập thất bại. Thử lại nhé!");
        } finally {
            setLoading(false);
        }
    };

    return { login, loading, error };
}