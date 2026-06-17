import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Navbar.css";

export default function Navbar() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [menuOpen, setMenuOpen] = useState(false);

    // login / logout /avatar)
    useEffect(() => {
        const syncUser = () => {
            const stored = localStorage.getItem("cst_user");
            setUser(stored ? JSON.parse(stored) : null);
        };
        syncUser();

        // updated login, updateProfile, updateAvatar
        window.addEventListener("storage", syncUser);
        window.addEventListener("cst_user_updated", syncUser);
        return () => {
            window.removeEventListener("storage", syncUser);
            window.removeEventListener("cst_user_updated", syncUser);
        };
    }, []);

    // Đóng dropdown khi click ngoài
    useEffect(() => {
        const close = (e) => {
            if (!e.target.closest(".user-menu")) setMenuOpen(false);
        };
        document.addEventListener("click", close);
        return () => document.removeEventListener("click", close);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("cst_token");
        localStorage.removeItem("cst_user");
        window.location.href = "/";
    };

    // avatar
    const AvatarSm = () =>
        user?.avatarUrl ? (
            <img
                src={user.avatarUrl}
                alt="avatar"
                className="user-avatar-sm user-avatar-img"
                onError={(e) => { e.target.onerror = null; e.target.style.display = "none"; }}
            />
        ) : (
            <div className="user-avatar-sm user-avatar-fallback">
                {user?.fullName?.charAt(0).toUpperCase()}
            </div>
        );

    const AvatarLg = () =>
        user?.avatarUrl ? (
            <img
                src={user.avatarUrl}
                alt="avatar"
                className="dh-avatar dh-avatar-img"
                onError={(e) => { e.target.onerror = null; e.target.style.display = "none"; }}
            />
        ) : (
            <div className="dh-avatar dh-avatar-fallback">
                {user?.fullName?.charAt(0).toUpperCase()}
            </div>
        );

    return (
        <nav className="navbar">
            <div className="nav-inner">
                <div className="nav-brand">
                    <a href="/home" className="brand-name">
                        CST Shop
                    </a>
                </div>

                <ul className="nav-links">
                    <li><a href="/home">Trang chủ</a></li>
                    <li><a href="/fashion">Thời trang</a></li>
                    <li><a href="/material">Vật liệu</a></li>
                    <li><a href="/#events">Sự kiện</a></li>
                    <li><a href="/#contact">Liên hệ</a></li>
                </ul>

                <div className="nav-right">

                    {/* ── Chưa đăng nhập ── */}
                    {!user && (
                        <div className="nav-auth">
                            <Link to="/login" className="btn-login">Đăng nhập</Link>
                            <Link to="/register" className="btn-register">Đăng ký</Link>
                        </div>
                    )}

                    {/* ── Đã đăng nhập ── */}
                    {user && (             
                            <div
                                className="user-menu"
                                onClick={(e) => { e.stopPropagation(); setMenuOpen(o => !o); }}
                            >
                                <AvatarSm />
                                <span className="user-name-short">
                                    {user.fullName?.split(" ").pop()}
                                </span>
                                <i className={`bi bi-chevron-${menuOpen ? "up" : "down"} chevron`}></i>

                                {menuOpen && (
                                    <div className="dropdown-menu">
                                        <div className="dropdown-header">
                                            <AvatarLg />
                                            <div>
                                                <div className="dh-name">{user.fullName}</div>
                                                <div className="dh-email">{user.email}</div>
                                            </div>
                                        </div>
                                        <div className="dropdown-divider" />
                                        <button
                                            className="dropdown-item"
                                            onClick={() => { setMenuOpen(false); navigate("/profile"); }}
                                        >
                                            <i className="bi bi-person"></i> Hồ sơ
                                        </button>
                                        <button
                                            className="dropdown-item"
                                            onClick={() => { setMenuOpen(false); navigate("/orders"); }}
                                        >
                                            <i className="bi bi-box-seam"></i> Đơn hàng
                                        </button>
                                        <button className="dropdown-item"
                                            onClick={() => { setMenuOpen(false); navigate("/wishlist"); }}
                                        >
                                            <i className="bi bi-heart"></i> Yêu thích
                                        </button>
                                        {user?.role_id === 2 && (
                                            <button className="dropdown-item"
                                                onClick={() => { setMenuOpen(false); navigate("/seller"); }}
                                            >
                                                <i className="bi bi-shop"></i> Vào bán hàng
                                            </button>
                                        )}
                                        <div className="dropdown-divider" />
                                        <button className="dropdown-item logout" onClick={handleLogout}>
                                            <i className="bi bi-box-arrow-right"></i> Đăng xuất
                                        </button>
                                    </div>
                                )}
                            </div>
                    )}
                </div>
            </div>
        </nav>
    );
}