import { useEffect } from "react";
import { useFacebookAuth } from "../hooks/useFacebookAuth";
import "./FacebookButton.css";

export default function FacebookButton({ label = "Tiếp tục với Facebook" }) {
    const { handleFacebookSuccess, handleFacebookError, loading, error } = useFacebookAuth();

    useEffect(() => {
        if (window.FB) { initFB(); return; }
        if (!document.getElementById("facebook-jssdk")) {
            const s = document.createElement("script");
            s.id = "facebook-jssdk";
            s.src = "https://connect.facebook.net/vi_VN/sdk.js";
            s.async = true; s.defer = true;
            document.body.appendChild(s);
        }
        window.fbAsyncInit = initFB;
    }, []); 

    function initFB() {
        window.FB.init({
            appId:   process.env.REACT_APP_FACEBOOK_APP_ID,
            cookie:  true, xfbml: true, version: "v20.0"
        });
    }

    const handleClick = () => {
        if (!window.FB) { handleFacebookError("Facebook SDK chưa tải. Thử lại."); return; }
        window.FB.login(
            (res) => res.authResponse
                ? handleFacebookSuccess(res.authResponse.accessToken)
                : handleFacebookError(""),
            { scope: "public_profile,email" }
        );
    };

    return (
        <div className="facebook-btn-wrap">
            {error && <p className="facebook-error"> {error}</p>}
            <button
                type="button"
                className="btn-social"
                onClick={handleClick}
                disabled={loading}
            >
                {loading ? <span className="spinner-sm" /> : <FacebookIcon />}
                {loading ? "Đang xác thực..." : label}
            </button>
        </div>
    );
}

function FacebookIcon() {
    return (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
    );
}
