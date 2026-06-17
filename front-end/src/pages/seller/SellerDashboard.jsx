import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import sellerService from "../../services/sellerService";
import "./SellerDashboard.css";

const fmt = (n) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);

export default function SellerDashboard() {
    const navigate = useNavigate();
    const { user } = useOutletContext();
    const [stats, setStats]   = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError]   = useState("");

    useEffect(() => {
        sellerService.getStats()
            .then(r => setStats(r.data.data))
            .catch(() => setError("Không thể tải dữ liệu. Vui lòng thử lại."))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return (
        <div className="sd-loading">
            <div className="sd-spinner" />
            <span>Đang tải dữ liệu...</span>
        </div>
    );

    if (error) return (
        <div className="sd-error">
            <i className="bi bi-exclamation-triangle"></i>
            <p>{error}</p>
        </div>
    );

    const CARDS = [
        {
            icon: "bi-box-seam",
            color: "purple",
            label: "Sản phẩm đang bán",
            value: stats.totalProducts,
            unit: "sản phẩm",
        },
        {
            icon: "bi-receipt",
            color: "blue",
            label: "Tổng đơn hàng",
            value: stats.totalOrders,
            unit: "đơn",
        },
        {
            icon: "bi-cash-coin",
            color: "green",
            label: "Doanh thu",
            value: fmt(stats.totalRevenue),
            unit: "",
        },
    ];

    return (
        <div className="sd-page">
            {/* Header */}
            <div className="sd-header">
                <div>
                    <h1 className="sd-title">Xin chào, {user.fullName?.split(" ").pop()} 👋</h1>
                    <p className="sd-subtitle">Đây là tổng quan gian hàng của bạn hôm nay.</p>
                </div>
                <button
                    className="sd-add-btn"
                    onClick={() => navigate("/seller/products")}
                >
                    <i className="bi bi-plus-lg"></i> Đăng sản phẩm
                </button>
            </div>

            {/* Stat cards */}
            <div className="sd-cards">
                {CARDS.map((c, i) => (
                    <div key={i} className={`sd-card sd-card--${c.color}`}>
                        <div className="sd-card-icon">
                            <i className={`bi ${c.icon}`}></i>
                        </div>
                        <div className="sd-card-body">
                            <div className="sd-card-label">{c.label}</div>
                            <div className="sd-card-value">
                                {c.value}
                                {c.unit && <span className="sd-card-unit"> {c.unit}</span>}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Recent products */}
            <div className="sd-section">
                <div className="sd-section-header">
                    <h2 className="sd-section-title">Sản phẩm mới đăng</h2>
                    <button
                        className="sd-see-all"
                        onClick={() => navigate("/seller/products")}
                    >
                        Xem tất cả <i className="bi bi-arrow-right"></i>
                    </button>
                </div>

                {stats.recentProducts.length === 0 ? (
                    <div className="sd-empty">
                        <i className="bi bi-bag-x"></i>
                        <p>Bạn chưa có sản phẩm nào.</p>
                        <button
                            className="sd-add-btn"
                            onClick={() => navigate("/seller/products")}
                        >
                            <i className="bi bi-plus-lg"></i> Đăng ngay
                        </button>
                    </div>
                ) : (
                    <div className="sd-product-list">
                        {stats.recentProducts.map(p => (
                            <div key={p.product_id} className="sd-product-row">
                                <img
                                    className="sd-product-img"
                                    src={p.image_url}
                                    alt={p.product_name}
                                    onError={e => { e.target.src = "https://placehold.co/56x56/160d24/8b7fa8?text=?"; }}
                                />
                                <div className="sd-product-info">
                                    <div className="sd-product-name">{p.product_name}</div>
                                    <div className="sd-product-sub">
                                        {p.subcategory?.subcategory_name ?? "—"}
                                    </div>
                                </div>
                                <div className="sd-product-price">{fmt(p.base_price)}</div>
                                <div className={`sd-product-badge ${p.is_active ? "active" : "inactive"}`}>
                                    {p.is_active ? "Đang bán" : "Ẩn"}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}