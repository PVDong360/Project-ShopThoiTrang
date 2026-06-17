import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import "./SellerLayout.css";

const NAV_ITEMS = [
    { to: "/seller",         icon: "bi-grid-1x2",      label: "Tổng quan",      end: true },
    { to: "/seller/products","icon": "bi-plus-square",  label: "Đăng sản phẩm" },
];

export default function SellerLayout() {
    const navigate  = useNavigate();
    const [user, setUser] = useState(null);
    const [sideOpen, setSideOpen] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem("cst_user");
        if (!stored) { navigate("/login"); return; }
        const u = JSON.parse(stored);
        if (u.role_id !== 2) { navigate("/home"); return; }
        setUser(u);
    }, [navigate]);

    if (!user) return null;

    return (
        <div className="sl-root">
            {sideOpen && <div className="sl-overlay" onClick={() => setSideOpen(false)} />}

            {/*  SIDEBAR  */}
            <aside className={`sl-sidebar${sideOpen ? " open" : ""}`}>
                {/* Brand */}
                <div className="sl-brand">
                    <i className="bi bi-shop-window"></i>
                    <span>Bán hàng</span>
                </div>

                {/* Shop info */}
                <div className="sl-shop-info">
                    <div className="sl-shop-avatar">
                        {user.avatarUrl
                            ? <img src={user.avatarUrl} alt="avatar" />
                            : <span>{user.fullName?.charAt(0).toUpperCase()}</span>
                        }
                    </div>
                    <div className="sl-shop-meta">
                        <div className="sl-shop-name">{user.fullName}</div>
                        <div className="sl-shop-badge">
                            <i className="bi bi-patch-check-fill"></i> Người bán
                        </div>
                    </div>
                </div>

                <div className="sl-divider" />

                {/* Nav */}
                <nav className="sl-nav">
                    {NAV_ITEMS.map(item => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={({ isActive }) =>
                                `sl-nav-item${isActive ? " active" : ""}`
                            }
                            onClick={() => setSideOpen(false)}
                        >
                            <i className={`bi ${item.icon}`}></i>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="sl-sidebar-footer">
                    <button
                        className="sl-back-btn"
                        onClick={() => navigate("/home")}
                    >
                        <i className="bi bi-arrow-left-short"></i>
                        Về trang chủ
                    </button>
                </div>
            </aside>

            {/* MAIN */}
            <div className="sl-main">
                <header className="sl-topbar">
                    <button className="sl-menu-btn" onClick={() => setSideOpen(o => !o)}>
                        <i className="bi bi-list"></i>
                    </button>
                    <span className="sl-topbar-title">CST Shop — Người bán</span>
                    <div className="sl-topbar-avatar">
                        {user.avatarUrl
                            ? <img src={user.avatarUrl} alt="avatar" />
                            : <span>{user.fullName?.charAt(0).toUpperCase()}</span>
                        }
                    </div>
                </header>

                <div className="sl-content">
                    <Outlet context={{ user }} />
                </div>
            </div>
        </div>
    );
}