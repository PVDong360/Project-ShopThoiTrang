import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import Navbar  from "../components/Navbar";
import Footer  from "../components/Footer";
import wishlistService from "../services/wishlistService";
import productService  from "../services/productService";
import "./Wishlist.css";

const fmt = (n) => Number(n)?.toLocaleString("vi-VN") + "đ";

export default function Wishlist() {
    const [items,   setItems]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast,   setToast]   = useState("");

    const token = localStorage.getItem("cst_token");

    const load = useCallback(() => {
        if (!token) return;
        setLoading(true);
        wishlistService.getWishlist()
            .then(r => setItems(r.data.data || []))
            .catch(() => setItems([]))
            .finally(() => setLoading(false));
    }, [token]);

    useEffect(() => { load(); }, [load]);

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(""), 2500);
    };

    const handleRemove = async (productId) => {
        try {
            await wishlistService.toggle(productId);
            setItems(prev => prev.filter(p => p.product_id !== productId));
            showToast("Đã bỏ khỏi yêu thích");
        } catch {
            showToast("Có lỗi xảy ra, vui lòng thử lại");
        }
    };

    if (!token) {
        return (
            <div className="wl-page">
                <Navbar />
                <div className="wl-empty-hero">
                    <i className="bi bi-heart"></i>
                    <h2>Bạn chưa đăng nhập</h2>
                    <p>Đăng nhập để xem danh sách yêu thích của bạn.</p>
                    <Link to="/login" className="wl-login-btn">Đăng nhập</Link>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="wl-page">
            <Navbar />

            {toast && <div className="wl-toast">{toast}</div>}

            <div className="wl-hero">
                <div className="wl-hero-bg" />
                <div className="wl-hero-content">
                    <div className="wl-breadcrumb">
                        <Link to="/">Trang chủ</Link>
                        <span>›</span>
                        <span>Yêu thích</span>
                    </div>
                    <h1><i className="bi bi-heart-fill"></i> Sản phẩm yêu thích</h1>
                    <p>{loading ? "Đang tải..." : `${items.length} sản phẩm`}</p>
                </div>
            </div>

            <div className="wl-container">
                {loading ? (
                    <div className="wl-grid">
                        {[...Array(4)].map((_, i) => (
                            <div key={i} className="wl-card wl-skeleton" />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <div className="wl-empty">
                        <i className="bi bi-heart"></i>
                        <h3>Chưa có sản phẩm yêu thích</h3>
                    </div>
                ) : (
                    <div className="wl-grid">
                        {items.map(p => {
                            const img     = productService.getImageUrl(p.image_url);
                            const isUrl   = img && (img.startsWith("http") || img.startsWith("/"));
                            const variants = p.variants || [];
                            const stock   = variants.reduce((s, v) => s + (v.stock_quantity || 0), 0);
                            const cat     = p.subcategory?.subcategory_name || "";
                            const isFashion = [1,2,3,4,5].includes(p.subcategory_id);

                            return (
                                <div key={p.product_id} className="wl-card">
                                    <div className="wl-card-thumb">
                                        {isUrl
                                            ? <img src={img} alt={p.product_name} className="wl-card-img" />
                                            : <span className="wl-card-emoji">🛍️</span>
                                        }
                                        {p.is_rentable && (
                                            <span className="wl-badge rent">Cho thuê</span>
                                        )}
                                        <button
                                            className="wl-remove-btn"
                                            onClick={() => handleRemove(p.product_id)}
                                            title="Bỏ yêu thích"
                                        >
                                            <i className="bi bi-heart-fill"></i>
                                        </button>
                                    </div>

                                    <div className="wl-card-body">
                                        {cat && <div className="wl-card-cat">{cat}</div>}
                                        <div className="wl-card-name">{p.product_name}</div>
                                        <div className="wl-card-price">{fmt(p.base_price)}</div>
                                        {p.is_rentable && p.rent_price && (
                                            <div className="wl-card-rent">
                                                Thuê: <strong>{fmt(p.rent_price)}</strong>/ngày
                                            </div>
                                        )}
                                        <div className={`wl-card-stock ${stock > 0 ? "in" : "out"}`}>
                                            {stock > 0 ? `Còn ${stock} sản phẩm` : "Hết hàng"}
                                        </div>

                                        <Link
                                            to={isFashion ? "/fashion" : "/material"}
                                            className="wl-go-btn"
                                        >
                                            <i className="bi bi-arrow-right-circle"></i> Xem sản phẩm
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <Footer />
        </div>
    );
}