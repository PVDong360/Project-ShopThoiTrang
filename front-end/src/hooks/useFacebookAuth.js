import { useState } from "react";
import authService  from "../services/authService";

export function useFacebookAuth() {
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState("");
    const handleFacebookSuccess = async (accessToken) => {
        setLoading(true);
        setError("");
        try {
            const res = await authService.facebookAuth(accessToken);
            const { token, user } = res.data.data;

            localStorage.setItem("cst_token", token);
            localStorage.setItem("cst_user",  JSON.stringify(user));
            window.location.href = "/";

        } catch (err) {
            const msg = err.response?.data?.message || "Đăng nhập Facebook thất bại. Thử lại nhé!";
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleFacebookError = (errorMessage) => {
        setError(errorMessage || "");
    };

    return { handleFacebookSuccess, handleFacebookError, loading, error };
}
