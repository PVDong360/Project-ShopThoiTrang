import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import useMaterials from "../hooks/useMaterials";
import useOrder     from "../hooks/useOrder";
import productService  from "../services/productService";
import wishlistService from "../services/wishlistService";
import "./Material.css";

//  Helpers
const fmt = (n) => Number(n)?.toLocaleString("vi-VN") + "đ";

const normalize = (p) => {
    const variants = p.variants || [];
    const inStock  = variants.reduce((s, v) => s + (v.stock_quantity || 0), 0);
    return {
        id:           p.product_id,
        name:         p.product_name,
        subcategory:  p.subcategory?.subcategory_name || "Vật liệu",
        subcategoryId: p.subcategory?.subcategory_id ?? null,
        img:      productService.getImageUrl(p.image_url),
        bg:       "var(--mat-surface2)",
        accent:   "var(--mat-accent)",
        icon:     "bi-scissors",
        buyPrice: parseFloat(p.base_price),
        inStock,
        badge:    inStock === 0 ? "Hết hàng" : inStock < 20 ? "Sắp hết" : null,
        variants,
        raw: p,
    };
};

const SORT_OPTS = [
    { value: "newest",     label: "Mới nhất"     },
    { value: "price_asc",  label: "Giá tăng dần" },
    { value: "price_desc", label: "Giá giảm dần" },
];

//  chọn biến thể
function VariantPicker({ variants, selectedId, onChange }) {
    if (!variants || variants.length === 0) return null;
    return (
        <div className="mat-variant-group">
            <div className="mat-modal-field-label">Chọn phân loại / đơn vị</div>
            <div className="mat-variant-list">
                {variants.map(v => {
                    const oos = v.stock_quantity === 0;
                    return (
                        <button
                            key={v.variant_id}
                            className={`mat-variant-btn ${selectedId === v.variant_id ? "selected" : ""} ${oos ? "oos" : ""}`}
                            onClick={() => !oos && onChange(v.variant_id)}
                            disabled={oos}
                            title={oos ? "Hết hàng" : `Còn ${v.stock_quantity}`}
                        >
                            {v.size || v.color || `#${v.variant_id}`}
                            {oos && <span className="mat-oos-tag">Hết</span>}
                        </button>
                    );
                })}
            </div>
            {selectedId && (() => {
                const v = variants.find(x => x.variant_id === selectedId);
                return v ? (
                    <div className="mat-variant-stock">Tồn kho: <strong>{v.stock_quantity}</strong></div>
                ) : null;
            })()}
        </div>
    );
}

//  modal mua
function BuyModal({ product, onClose, onConfirm, submitting, error }) {
    const [variantId, setVariantId] = useState(null);
    const [quantity,  setQty]       = useState(1);
    const [address,   setAddress]   = useState("");

    if (!product) return null;

    const selectedVariant = product.variants?.find(v => v.variant_id === variantId);
    const maxQty    = selectedVariant ? selectedVariant.stock_quantity : product.inStock;
    const unitPrice = selectedVariant?.price ? parseFloat(selectedVariant.price) : product.buyPrice;
    const total     = Math.round(unitPrice * quantity);
    const canSubmit = !submitting && address.trim().length > 5 && quantity >= 1;

    return (
        <div className="mat-modal-backdrop" onClick={onClose}>
            <div className="mat-modal" onClick={e => e.stopPropagation()}>
                <div className="mat-modal-header">
                    <h3><i className="bi bi-cart-check"></i> Đặt mua vật liệu</h3>
                    <button className="mat-modal-close" onClick={onClose} disabled={submitting}>
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                <div className="mat-modal-body">
                    {/* Sản phẩm */}
                    <div className="mat-modal-product">
                        {product.img && (product.img.startsWith("http") || product.img.startsWith("/"))
                            ? <img src={product.img} alt={product.name} className="mat-modal-img" />
                            : <i className={`bi ${product.icon || "bi-box"} mat-modal-icon`}></i>
                        }
                        <div>
                            <div className="mat-modal-pname">{product.name}</div>
                            <div className="mat-modal-psub">{product.subcategory}</div>
                            <div className="mat-modal-pprice" style={{ color: "var(--mat-accent)" }}>
                                {fmt(unitPrice)}
                            </div>
                        </div>
                    </div>

                    {/* biến thể */}
                    <VariantPicker
                        variants={product.variants}
                        selectedId={variantId}
                        onChange={setVariantId}
                    />

                    {/* Số lượng */}
                    <div className="mat-qty-row">
                        <span className="mat-modal-field-label">Số lượng</span>
                        <div className="mat-qty-ctrl">
                            <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={quantity <= 1}>−</button>
                            <span>{quantity}</span>
                            <button onClick={() => setQty(q => Math.min(maxQty || 999, q + 1))} disabled={quantity >= (maxQty || 999)}>+</button>
                        </div>
                    </div>

                    {/* Địa chỉ */}
                    <div className="mat-modal-field">
                        <label className="mat-modal-field-label">Địa chỉ nhận hàng</label>
                        <input
                            type="text"
                            className="mat-modal-text-input"
                            placeholder="Nhập địa chỉ giao hàng..."
                            value={address}
                            onChange={e => setAddress(e.target.value)}
                        />
                    </div>

                    {/* Tóm tắt */}
                    <div className="mat-modal-summary">
                        <div className="mat-sum-row">
                            <span>Đơn giá</span>
                            <strong>{fmt(unitPrice)}</strong>
                        </div>
                        <div className="mat-sum-row">
                            <span>Số lượng</span>
                            <strong>× {quantity}</strong>
                        </div>
                        <div className="mat-sum-divider" />
                        <div className="mat-sum-row mat-sum-total">
                            <span>Tổng thanh toán</span>
                            <strong style={{ color: "var(--mat-accent)" }}>{fmt(total)}</strong>
                        </div>
                    </div>

                    {error && (
                        <div className="mat-modal-error">
                            <i className="bi bi-exclamation-circle"></i> {error}
                        </div>
                    )}
                </div>

                <div className="mat-modal-footer">
                    <button className="mat-modal-cancel" onClick={onClose} disabled={submitting}>Hủy</button>
                    <button
                        className="mat-modal-confirm"
                        disabled={!canSubmit}
                        onClick={() => onConfirm({ variant_id: variantId, quantity, address_receive: address.trim() })}
                    >
                        {submitting
                            ? <><span className="mat-spinner"></span> Đang xử lý...</>
                            : <><i className="bi bi-cart-check"></i> Xác nhận đặt mua</>
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}

//  MaterialCard
function MaterialCard({ m, onBuy, onWish, wished }) {
    const isUrl = m.img && (m.img.startsWith("http") || m.img.startsWith("/"));
    return (
        <div className="mcard">
            <div className="mcard-thumb" style={{ background: m.bg }}>
                {isUrl
                    ? <img src={m.img} alt={m.name} className="mcard-img-real" />
                    : <i className={`bi ${m.icon} mcard-img-emoji`}></i>
                }
                <div className="mcard-texture" />

                {m.badge && (
                    <span className={`mcard-badge ${
                        m.badge === "Hết hàng" ? "b-stock" :
                        m.badge === "Sắp hết"  ? "b-hot"   : "b-new"
                    }`}>{m.badge}</span>
                )}

                <div className="mcard-overlay">
                    <button
                        className={`mat-wish-btn ${wished ? "wished" : ""}`}
                        onClick={() => onWish(m.id)}
                        title="Yêu thích"
                    >
                        <i className={wished ? "bi bi-heart-fill" : "bi bi-heart"}></i>
                    </button>
                </div>
            </div>

            <div className="mcard-info">
                <div className="mcard-name">{m.name}</div>

                <div className="mcard-type">
                    <span className="mcard-type-dot" style={{ background: m.accent }} />
                    {m.subcategory}
                </div>

                <div className="mat-stock">
                    {m.inStock > 0
                        ? <span className="stock-in">Còn {m.inStock} sản phẩm</span>
                        : <span className="stock-out">Hết hàng</span>
                    }
                </div>

                <div className="mcard-price-row">
                    <div className="mat-price-main">
                        <span className="mat-price-num" style={{ color: m.accent }}>
                            {fmt(m.buyPrice)}
                        </span>
                    </div>
                </div>

                <div className="mcard-btns">
                    <button
                        className="mat-btn-cart"
                        onClick={() => onBuy(m)}
                        disabled={m.inStock === 0}
                        style={{ opacity: m.inStock === 0 ? .45 : 1 }}
                    >
                        <i className="bi bi-cart-check"></i> Đặt mua
                    </button>
                </div>
            </div>
        </div>
    );
}

//  SkeletonCard
function SkeletonCard() {
    return (
        <div className="mcard skeleton-card">
            <div className="mcard-thumb" />
            <div className="mcard-info">
                <div className="mat-sk-line mat-sk-title" />
                <div className="mat-sk-line mat-sk-sub"   />
                <div className="mat-sk-line mat-sk-short" />
            </div>
        </div>
    );
}

//  Toast
function Toast({ msg, onDone }) {
    useEffect(() => {
        const t = setTimeout(onDone, 3000);
        return () => clearTimeout(t);
    }, [onDone]);
    return <div className="mat-toast">{msg}</div>;
}

//  Main page
export default function Material() {
    const {
        subcategories, products, pagination,
        loading, error, filters,
        updateFilter, updateSearch, setPage, resetFilters,
    } = useMaterials();

    const {
        modal, submitting, orderError,
        openBuyModal, closeModal, confirmBuy,
    } = useOrder();

    const [wished,      setWished]      = useState([]);
    const [toast,       setToast]       = useState("");
    const [viewMode,    setView]        = useState("grid");
    const [searchInput, setSearchInput] = useState("");

    const token = localStorage.getItem("cst_token");
    const cards = products.map(normalize);

    // Load wished IDs từ server khi có token
    useEffect(() => {
        if (!token) return;
        wishlistService.getWishlistIds()
            .then(r => setWished(r.data.data || []))
            .catch(() => {});
    }, [token]);

    const handleSearchChange = (val) => {
        setSearchInput(val);
        updateSearch(val);
    };

    const toggleWish = async (id) => {
        if (!token) { setToast("Vui lòng đăng nhập để lưu yêu thích"); return; }
        try {
            const res = await wishlistService.toggle(id);
            if (res.data.wished) {
                setWished(prev => [...prev, id]);
                setToast("Đã thêm vào yêu thích ❤️");
            } else {
                setWished(prev => prev.filter(x => x !== id));
                setToast("Đã bỏ yêu thích");
            }
        } catch { setToast("Có lỗi xảy ra"); }
    };

    const handleConfirmBuy = (payload) => {
        confirmBuy(payload, (msg) => setToast(msg));
    };

    return (
        <div className="material-page">
            <Navbar />

            {/*  Hero  */}
            <div className="mat-hero">
                <div className="mat-hero-bg" />
                <div className="mat-hero-content">
                    <div className="mat-breadcrumb">
                        <Link to="/">Trang chủ</Link>
                        <span>›</span>
                        <span className="bc-current">Vật liệu</span>
                    </div>
                    <h1>Kho <em>Vật liệu</em> May mặc</h1>
                    <p>
                        Khám phá{" "}
                        <strong>{pagination.total || "..."}</strong>{" "}
                        vật liệu — vải, phụ liệu và nguyên liệu chất lượng cao
                    </p>
                </div>
            </div>

            {/*  Toolbar  */}
            <div className="mat-toolbar">
                <div className="mat-toolbar-inner">
                    <div className="mat-tb-search">
                        <i className="bi bi-search"></i>
                        <input
                            type="text"
                            placeholder="Tìm vật liệu, chất liệu..."
                            value={searchInput}
                            onChange={e => handleSearchChange(e.target.value)}
                        />
                        {searchInput && (
                            <button onClick={() => { setSearchInput(""); handleSearchChange(""); }}>
                                <i className="bi bi-x-lg"></i>
                            </button>
                        )}
                    </div>
                    <div className="mat-tb-right">
                        <span className="mat-result-count">
                            <strong>{pagination.total ?? cards.length}</strong> kết quả
                        </span>
                        <select value={filters.sort} onChange={e => updateFilter("sort", e.target.value)}>
                            {SORT_OPTS.map(o => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                        <div className="mat-view-toggle">
                            <button className={viewMode === "grid" ? "active" : ""} onClick={() => setView("grid")}>
                                <i className="bi bi-grid-3x3-gap"></i>
                            </button>
                            <button className={viewMode === "list" ? "active" : ""} onClick={() => setView("list")}>
                                <i className="bi bi-list-ul"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/*  Main layout  */}
            <div className="material-layout">

                {/*  Sidebar  */}
                <aside className="mat-filter-sidebar">
                    <div className="mat-sidebar-title">Bộ lọc</div>

                    <div className="mat-filter-group">
                        <div className="mat-filter-group-title">Loại vật liệu</div>

                        <label
                            className={`mat-filter-check ${!filters.subcategory_id ? "active" : ""}`}
                            onClick={() => updateFilter("subcategory_id", null)}
                        >
                            <div className={`mat-fcheck-box ${!filters.subcategory_id ? "checked" : ""}`}>
                                {!filters.subcategory_id && "✓"}
                            </div>
                            Tất cả
                            <span className="mat-filter-count">{pagination.total ?? 0}</span>
                        </label>

                        {subcategories.map(sub => (
                            <label
                                key={sub.subcategory_id}
                                className={`mat-filter-check ${Number(filters.subcategory_id) === Number(sub.subcategory_id) ? "active" : ""}`}
                                onClick={() =>
                                    updateFilter("subcategory_id",
                                        Number(filters.subcategory_id) === Number(sub.subcategory_id)
                                            ? null : Number(sub.subcategory_id)
                                    )
                                }
                            >
                                <div className={`mat-fcheck-box ${Number(filters.subcategory_id) === Number(sub.subcategory_id) ? "checked" : ""}`}>
                                    {Number(filters.subcategory_id) === Number(sub.subcategory_id) && "✓"}
                                </div>
                                {sub.subcategory_name}
                            </label>
                        ))}
                    </div>

                    <div className="mat-filter-group">
                        <div className="mat-filter-group-title">Giá tối đa / đơn vị</div>
                        <input
                            type="range" min={0} max={5000000} step={10000}
                            value={filters.max_price ?? 5000000}
                            onChange={e => updateFilter("max_price", Number(e.target.value) || null)}
                            className="mat-price-slider"
                        />
                        <div className="mat-price-range-display">
                            <span>0đ</span>
                            <span className="mat-price-max">
                                {filters.max_price ? fmt(filters.max_price) : "Tất cả"}
                            </span>
                        </div>
                    </div>

                    <button className="mat-filter-reset" onClick={resetFilters}>↺ Xóa bộ lọc</button>
                </aside>

                {/*  Main area  */}
                <main className="material-main">
                    {/* Type pills */}
                    <div className="type-pills">
                        <button
                            className={`type-pill ${!filters.subcategory_id ? "active" : ""}`}
                            onClick={() => updateFilter("subcategory_id", null)}
                        >
                            Tất cả
                        </button>
                        {subcategories.map(sub => (
                            <button
                                key={sub.subcategory_id}
                                className={`type-pill ${Number(filters.subcategory_id) === Number(sub.subcategory_id) ? "active" : ""}`}
                                onClick={() =>
                                    updateFilter("subcategory_id",
                                        Number(filters.subcategory_id) === Number(sub.subcategory_id)
                                            ? null : Number(sub.subcategory_id)
                                    )
                                }
                            >
                                {sub.subcategory_name}
                            </button>
                        ))}
                    </div>

                    {error && (
                        <div className="mat-empty-state">
                            <div className="mat-empty-icon">⚠️</div>
                            <h3>Lỗi kết nối</h3>
                            <p>{error}</p>
                        </div>
                    )}

                    {loading && !error && (
                        <div className={`mat-product-grid ${viewMode === "list" ? "list-mode" : ""}`}>
                            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                        </div>
                    )}

                    {!loading && !error && cards.length === 0 && (
                        <div className="mat-empty-state">
                            <div className="mat-empty-icon"><i className="bi bi-search"></i></div>
                            <h3>Không tìm thấy vật liệu</h3>
                            <p>Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
                        </div>
                    )}

                    {!loading && !error && cards.length > 0 && (
                        <div className={`mat-product-grid ${viewMode === "list" ? "list-mode" : ""}`}>
                            {cards.map(m => (
                                <MaterialCard
                                    key={m.id} m={m}
                                    onBuy={openBuyModal}
                                    onWish={toggleWish}
                                    wished={wished.includes(m.id)}
                                />
                            ))}
                        </div>
                    )}

                    {!loading && pagination.totalPages > 1 && (
                        <div className="mat-pagination">
                            <button
                                className="mat-page-btn"
                                disabled={filters.page <= 1}
                                onClick={() => setPage(filters.page - 1)}
                            >
                                ‹ Trước
                            </button>
                            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                                .filter(n => Math.abs(n - filters.page) <= 2)
                                .map(n => (
                                    <button
                                        key={n}
                                        className={`mat-page-btn ${n === filters.page ? "active" : ""}`}
                                        onClick={() => setPage(n)}
                                    >
                                        {n}
                                    </button>
                                ))
                            }
                            <button
                                className="mat-page-btn"
                                disabled={filters.page >= pagination.totalPages}
                                onClick={() => setPage(filters.page + 1)}
                            >
                                Sau ›
                            </button>
                        </div>
                    )}
                </main>
            </div>

            {/*  Modal  */}
            {modal?.type === "buy" && (
                <BuyModal
                    product={modal.product}
                    onClose={closeModal}
                    onConfirm={handleConfirmBuy}
                    submitting={submitting}
                    error={orderError}
                />
            )}

            {toast && <Toast msg={toast} onDone={() => setToast("")} />}

            <Footer />
        </div>
    );
}