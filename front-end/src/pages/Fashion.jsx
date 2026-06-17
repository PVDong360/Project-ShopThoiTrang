import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import useProducts from "../hooks/useProducts";
import useOrder    from "../hooks/useOrder";
import productService  from "../services/productService";
import wishlistService from "../services/wishlistService";
import "./Fashion.css";

//  Helpers
const fmt = (n) => Number(n)?.toLocaleString("vi-VN") + "đ";

const normalize = (p) => {
    const variants  = p.variants || [];
    const sizes     = [...new Set(variants.map(v => v.size).filter(Boolean))];
    const stock     = variants.reduce((sum, v) => sum + (v.stock_quantity || 0), 0);
    return {
        id:           p.product_id,
        name:         p.product_name,
        sellerId:     p.seller_id,
        category:     p.subcategory?.subcategory_name || "Khác",
        subcategoryId: p.subcategory?.subcategory_id ?? null,
        sizes,
        variants,
        buyPrice:  parseFloat(p.base_price),
        rentPrice: p.rent_price ? parseFloat(p.rent_price) : null,
        canRent:   p.is_rentable,
        img:       productService.getImageUrl(p.image_url),
        stock,
        raw: p,
    };
};

const SORT_OPTS = [
    { value: "newest",     label: "Mới nhất"     },
    { value: "price_asc",  label: "Giá tăng dần" },
    { value: "price_desc", label: "Giá giảm dần" },
];

//  ProductCard
function ProductCard({ p, onBuy, onRent, onWish, wished }) {
    const isUrl = p.img && (p.img.startsWith("http") || p.img.startsWith("/"));
    return (
        <div className="fcard">
            <div className="fcard-thumb">
                {isUrl
                    ? <img src={p.img} alt={p.name} className="fcard-img-real" />
                    : <span className="fcard-img">👗</span>
                }
                <div className="fcard-overlay">
                    <button
                        className={`fas-wish-btn ${wished ? "wished" : ""}`}
                        onClick={() => onWish(p.id)}
                        title="Yêu thích"
                    >
                        <i className={wished ? "bi bi-heart-fill" : "bi bi-heart"}></i>
                    </button>
                </div>
                {p.canRent && (
                    <span className="fcard-badge b-rent">Cho thuê</span>
                )}
            </div>

            <div className="fcard-info">
                <div className="fcard-name">{p.name}</div>

                {p.sizes.length > 0 && (
                    <div className="fcard-sizes">
                        {p.sizes.slice(0, 4).map(s => (
                            <span key={s} className="size-dot">{s}</span>
                        ))}
                        {p.sizes.length > 4 && <span className="size-more">+{p.sizes.length - 4}</span>}
                    </div>
                )}

                <div className="fcard-stock">
                    {p.stock > 0
                        ? <span className="stock-in">Còn {p.stock} sản phẩm</span>
                        : <span className="stock-out">Hết hàng</span>
                    }
                </div>

                <div className="fcard-price-row">
                    <div className="fcard-prices">
                        <div className="price-buy">
                            <span className="fas-price-label">Mua:</span>
                            <span className="fas-price-val" style={{ color: "#2563eb" }}>{fmt(p.buyPrice)}</span>
                        </div>
                        <div className={`price-rent ${!(p.canRent && p.rentPrice) ? "empty-rent" : ""}`}>
            {p.canRent && p.rentPrice ? (
                <>
                    <span className="fas-price-label">Thuê:</span>
                    <span className="fas-price-val rent-color">
                        {fmt(p.rentPrice)}
                        <small>/ngày</small>
                    </span>
                </>
            ) : (
                <span>&nbsp;</span>
            )}
        </div>
    </div>
                </div>

                <div className="fcard-btns">
                    <button
                        className="fas-btn-buy"
                        onClick={() => onBuy(p)}
                        disabled={p.stock === 0}
                    >
                        <i className="bi bi-bag"></i> Mua ngay
                    </button>
                    {p.canRent ? (
                        <button
                            className="fas-btn-rent"
                            onClick={() => onRent(p)}
                            disabled={p.stock === 0}
                        >
                            <i className="bi bi-calendar-check"></i> Thuê đồ
                        </button>
                    ) : (
                        <button className="fas-btn-rent disabled" disabled>
                            <i className="bi bi-x-lg"></i> Không cho thuê
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

// Chọn biến thể
function VariantPicker({ variants, selectedId, onChange }) {
    if (!variants || variants.length === 0) return null;
    return (
        <div className="fas-variant-group">
            <div className="fas-modal-field-label">Chọn kích cỡ / biến thể</div>
            <div className="fas-variant-list">
                {variants.map(v => {
                    const outOfStock = v.stock_quantity === 0;
                    return (
                        <button
                            key={v.variant_id}
                            className={`fas-variant-btn ${selectedId === v.variant_id ? "selected" : ""} ${outOfStock ? "oos" : ""}`}
                            onClick={() => !outOfStock && onChange(v.variant_id)}
                            disabled={outOfStock}
                            title={outOfStock ? "Hết hàng" : `Còn ${v.stock_quantity}`}
                        >
                            {v.size || v.color || `#${v.variant_id}`}
                            {outOfStock && <span className="fas-oos-tag">Hết</span>}
                        </button>
                    );
                })}
            </div>
            {selectedId && (() => {
                const v = variants.find(x => x.variant_id === selectedId);
                return v ? (
                    <div className="fas-variant-stock">Còn lại: <strong>{v.stock_quantity}</strong> sản phẩm</div>
                ) : null;
            })()}
        </div>
    );
}

//  nhập địa chỉ
function AddressInput({ value, onChange }) {
    return (
        <div className="fas-modal-field">
            <label className="fas-modal-field-label">Địa chỉ nhận hàng</label>
            <input
                type="text"
                className="fas-modal-text-input"
                placeholder="Nhập địa chỉ giao hàng..."
                value={value}
                onChange={e => onChange(e.target.value)}
            />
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
    const maxQty = selectedVariant
        ? selectedVariant.stock_quantity
        : product.stock;
    const unitPrice = selectedVariant?.price
        ? parseFloat(selectedVariant.price)
        : product.buyPrice;
    const total = Math.round(unitPrice * quantity);

    const canSubmit = !submitting && address.trim().length > 5 && quantity >= 1 && total > 0;

    const handleConfirm = () => {
        onConfirm({ variant_id: variantId, quantity, address_receive: address.trim() });
    };

    return (
        <div className="fas-modal-backdrop" onClick={onClose}>
            <div className="fas-modal" onClick={e => e.stopPropagation()}>
                <div className="fas-modal-header">
                    <h3><i className="bi bi-bag-check"></i> Mua ngay</h3>
                    <button className="fas-modal-close" onClick={onClose} disabled={submitting}>
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                <div className="fas-modal-body">
                    {/* Thông tin */}
                    <div className="fas-modal-product">
                        {product.img && (product.img.startsWith("http") || product.img.startsWith("/"))
                            ? <img src={product.img} alt={product.name} className="fas-modal-img" />
                            : <span className="fas-modal-img">👗</span>
                        }
                        <div>
                            <div className="fas-modal-pname">{product.name}</div>
                            <div className="fas-modal-pprice" style={{ color: "#60a5fa" }}>
                                {fmt(unitPrice)}
                            </div>
                        </div>
                    </div>

                    {/* Chọn biến thể */}
                    <VariantPicker
                        variants={product.variants}
                        selectedId={variantId}
                        onChange={setVariantId}
                    />

                    {/* Số lượng */}
                    <div className="fas-qty-row">
                        <span className="fas-modal-field-label">Số lượng</span>
                        <div className="fas-qty-ctrl">
                            <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={quantity <= 1}>−</button>
                            <span>{quantity}</span>
                            <button onClick={() => setQty(q => Math.min(maxQty || 99, q + 1))} disabled={quantity >= (maxQty || 99)}>+</button>
                        </div>
                    </div>

                    {/* Địa chỉ */}
                    <AddressInput value={address} onChange={setAddress} />

                    {/* Tổng tiền */}
                    <div className="fas-modal-summary">
                        <div className="fas-sum-row">
                            <span>Đơn giá</span>
                            <strong>{fmt(unitPrice)}</strong>
                        </div>
                        <div className="fas-sum-row">
                            <span>Số lượng</span>
                            <strong>× {quantity}</strong>
                        </div>
                        <div className="fas-sum-divider" />
                        <div className="fas-sum-row fas-sum-total">
                            <span>Tổng thanh toán</span>
                            <strong style={{ color: "#60a5fa" }}>{fmt(total)}</strong>
                        </div>
                    </div>

                    {/* Error */}
                    {error && <div className="fas-modal-error"><i className="bi bi-exclamation-circle"></i> {error}</div>}
                </div>

                <div className="fas-modal-footer">
                    <button className="fas-modal-cancel" onClick={onClose} disabled={submitting}>Hủy</button>
                    <button
                        className="fas-modal-confirm buy-confirm"
                        disabled={!canSubmit}
                        onClick={handleConfirm}
                    >
                        {submitting
                            ? <><span className="fas-spinner"></span> Đang xử lý...</>
                            : <><i className="bi bi-bag-check"></i> Xác nhận mua</>
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}

//  modal thuê 
function RentModal({ product, onClose, onConfirm, submitting, error }) {
    const [variantId,  setVariantId]  = useState(null);
    const [quantity,   setQty]        = useState(1);
    const [startDate,  setStart]      = useState("");
    const [endDate,    setEnd]        = useState("");
    const [address,    setAddress]    = useState("");
    const today = new Date().toISOString().split("T")[0];

    if (!product) return null;

    const days = startDate && endDate
        ? Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / 86400000))
        : 0;

    const selectedVariant = product.variants?.find(v => v.variant_id === variantId);
    const maxQty    = selectedVariant ? selectedVariant.stock_quantity : product.stock;
    const dayPrice  = product.rentPrice || Math.round(product.buyPrice * 0.1);
    const itemTotal = days * dayPrice * quantity;
    const deposit   = Math.round(dayPrice * quantity * 0.3);

    const canSubmit = !submitting && days > 0 && address.trim().length > 5 && quantity >= 1;

    const handleConfirm = () => {
        onConfirm({
            variant_id:      variantId,
            quantity,
            rent_start_date: startDate,
            rent_end_date:   endDate,
            address_receive: address.trim(),
        });
    };

    return (
        <div className="fas-modal-backdrop" onClick={onClose}>
            <div className="fas-modal" onClick={e => e.stopPropagation()}>
                <div className="fas-modal-header">
                    <h3><i className="bi bi-calendar-check"></i> Đặt lịch thuê</h3>
                    <button className="fas-modal-close" onClick={onClose} disabled={submitting}>
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                <div className="fas-modal-body">
                    {/* Sản phẩm */}
                    <div className="fas-modal-product">
                        {product.img && (product.img.startsWith("http") || product.img.startsWith("/"))
                            ? <img src={product.img} alt={product.name} className="fas-modal-img" />
                            : <span className="fas-modal-img">👗</span>
                        }
                        <div>
                            <div className="fas-modal-pname">{product.name}</div>
                            <div className="fas-modal-pprice" style={{ color: "#34d399" }}>
                                {fmt(dayPrice)}/ngày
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
                    <div className="fas-qty-row">
                        <span className="fas-modal-field-label">Số lượng</span>
                        <div className="fas-qty-ctrl">
                            <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={quantity <= 1}>−</button>
                            <span>{quantity}</span>
                            <button onClick={() => setQty(q => Math.min(maxQty || 99, q + 1))} disabled={quantity >= (maxQty || 99)}>+</button>
                        </div>
                    </div>

                    {/* Ngày */}
                    <div className="fas-modal-dates">
                        <div className="fas-modal-field">
                            <label className="fas-modal-field-label">Ngày bắt đầu thuê</label>
                            <input
                                type="date" min={today} value={startDate}
                                className="fas-date-input"
                                onChange={e => { setStart(e.target.value); setEnd(""); }}
                            />
                        </div>
                        <div className="fas-modal-field">
                            <label className="fas-modal-field-label">Ngày trả đồ</label>
                            <input
                                type="date" min={startDate || today} value={endDate}
                                className="fas-date-input"
                                onChange={e => setEnd(e.target.value)}
                                disabled={!startDate}
                            />
                        </div>
                    </div>

                    {/* Địa chỉ */}
                    <AddressInput value={address} onChange={setAddress} />

                    {/* Tóm tắt */}
                    {days > 0 && (
                        <div className="fas-modal-summary">
                            <div className="fas-sum-row"><span>Số ngày thuê</span><strong>{days} ngày</strong></div>
                            <div className="fas-sum-row"><span>Giá/ngày × số lượng</span><strong>{fmt(dayPrice)} × {quantity}</strong></div>
                            <div className="fas-sum-row"><span>Tiền thuê</span><strong>{fmt(itemTotal)}</strong></div>
                            <div className="fas-sum-row"><span>Đặt cọc (30%)</span><strong>{fmt(deposit)}</strong></div>
                            <div className="fas-sum-divider" />
                            <div className="fas-sum-row fas-sum-total">
                                <span>Tổng thanh toán</span>
                                <strong style={{ color: "#34d399" }}>{fmt(itemTotal + deposit)}</strong>
                            </div>
                            <div className="fas-sum-note"><i className="bi bi-info-circle"></i> Hoàn cọc sau khi trả đồ nguyên vẹn đúng hạn</div>
                        </div>
                    )}

                    {error && <div className="fas-modal-error"><i className="bi bi-exclamation-circle"></i> {error}</div>}
                </div>

                <div className="fas-modal-footer">
                    <button className="fas-modal-cancel" onClick={onClose} disabled={submitting}>Hủy</button>
                    <button
                        className="fas-modal-confirm"
                        disabled={!canSubmit}
                        onClick={handleConfirm}
                    >
                        {submitting
                            ? <><span className="fas-spinner"></span> Đang xử lý...</>
                            : <>Xác nhận thuê →</>
                        }
                    </button>
                </div>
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
    return <div className="fas-toast">{msg}</div>;
}

//  SkeletonCard
function SkeletonCard() {
    return (
        <div className="fcard skeleton-card">
            <div className="fcard-thumb" />
            <div className="fcard-info">
                <div className="fas-sk-line fas-sk-title" />
                <div className="fas-sk-line fas-sk-sub"   />
                <div className="fas-sk-line fas-sk-short" />
            </div>
        </div>
    );
}


//  Main Fashion Page
export default function Fashion() {
    const {
        subcategories,
        products, pagination,
        loading, error,
        filters,
        updateFilter, updateSearch, setPage, resetFilters,
    } = useProducts();

    const {
        modal, submitting, orderError,
        openBuyModal, openRentModal,
        closeModal, confirmBuy, confirmRent,
    } = useOrder();

    const [wished,      setWished]      = useState([]);
    const [toast,       setToast]       = useState("");
    const [viewMode,    setView]        = useState("grid");
    const [searchInput, setSearchInput] = useState("");

    const token = localStorage.getItem("cst_token");
    const cards = products.map(normalize);

    // Load wished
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
    const handleConfirmRent = (payload) => {
        confirmRent(payload, (msg) => setToast(msg));
    };

    return (
        <div className="fashion-page">
            <Navbar />

            {/*  Page hero  */}
            <div className="page-hero">
                <div className="page-hero-bg" />
                <div className="page-hero-content">
                    <div className="fas-breadcrumb">
                        <Link to="/">Trang chủ</Link>
                        <span>›</span>
                        <span className="bc-current">Thời trang</span>
                    </div>
                    <h1>Bộ sưu tập <em>Thời trang</em></h1>
                    <p>
                        Khám phá{" "}
                        <strong>{pagination.total || "..."}</strong>{" "}
                        sản phẩm thời trang — mua hoặc thuê theo nhu cầu
                    </p>
                </div>
            </div>

            {/*  Toolbar  */}
            <div className="fas-toolbar">
                <div className="fas-toolbar-inner">
                    <div className="fas-tb-search">
                        <i className="bi bi-search"></i>
                        <input
                            type="text"
                            placeholder="Tìm sản phẩm, thương hiệu..."
                            value={searchInput}
                            onChange={e => handleSearchChange(e.target.value)}
                        />
                        {searchInput && (
                            <button onClick={() => { setSearchInput(""); handleSearchChange(""); }}>
                                <i className="bi bi-x-lg"></i>
                            </button>
                        )}
                    </div>
                    <div className="fas-tb-right">
                        <span className="fas-result-count">
                            <strong>{pagination.total ?? cards.length}</strong> sản phẩm
                        </span>
                        <select value={filters.sort} onChange={e => updateFilter("sort", e.target.value)}>
                            {SORT_OPTS.map(o => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                        <div className="fas-view-toggle">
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
            <div className="fashion-layout">

                {/*  Sidebar  */}
                <aside className="fas-filter-sidebar">
                    <div className="fas-sidebar-title">Bộ lọc</div>

                    <div className="fas-filter-group">
                        <div className="fas-filter-group-title">Loại trang phục</div>

                        <label
                            className={`fas-filter-check ${!filters.subcategory_id ? "active" : ""}`}
                            onClick={() => updateFilter("subcategory_id", null)}
                        >
                            <div className={`fas-fcheck-box ${!filters.subcategory_id ? "checked" : ""}`}>
                                {!filters.subcategory_id && "✓"}
                            </div>
                            Tất cả
                            <span className="fas-filter-count">{pagination.total ?? 0}</span>
                        </label>

                        {subcategories.map(sub => (
                            <label
                                key={sub.subcategory_id}
                                className={`fas-filter-check ${Number(filters.subcategory_id) === Number(sub.subcategory_id) ? "active" : ""}`}
                                onClick={() =>
                                    updateFilter("subcategory_id",
                                        Number(filters.subcategory_id) === Number(sub.subcategory_id)
                                            ? null : Number(sub.subcategory_id)
                                    )
                                }
                            >
                                <div className={`fas-fcheck-box ${Number(filters.subcategory_id) === Number(sub.subcategory_id) ? "checked" : ""}`}>
                                    {Number(filters.subcategory_id) === Number(sub.subcategory_id) && "✓"}
                                </div>
                                {sub.subcategory_name}
                            </label>
                        ))}
                    </div>

                    <div className="fas-filter-group">
                        <div className="fas-filter-group-title">Loại giao dịch</div>
                        <label
                            className={`fas-filter-check ${filters.is_rentable === true ? "active" : ""}`}
                            onClick={() => updateFilter("is_rentable", filters.is_rentable === true ? null : true)}
                        >
                            <div className={`fas-fcheck-box ${filters.is_rentable === true ? "checked" : ""}`}>
                                {filters.is_rentable === true && "✓"}
                            </div>
                            Chỉ xem sản phẩm cho thuê
                        </label>
                    </div>

                    <div className="fas-filter-group">
                        <div className="fas-filter-group-title">Khoảng giá tối đa</div>
                        <input
                            type="range" min={0} max={5000000} step={100000}
                            value={filters.max_price ?? 5000000}
                            onChange={e => updateFilter("max_price", Number(e.target.value) || null)}
                            className="fas-price-slider"
                        />
                        <div className="fas-price-range-display">
                            <span>0đ</span>
                            <span className="fas-price-max">
                                {filters.max_price ? fmt(filters.max_price) : "Tất cả"}
                            </span>
                        </div>
                    </div>

                    <button className="fas-filter-reset" onClick={resetFilters}>↺ Xóa bộ lọc</button>
                </aside>

                {/*  Product area  */}
                <main className="fashion-main">
                    {/* Subcategory pills */}
                    <div className="cat-pills">
                        <button
                            className={`cat-pill ${!filters.subcategory_id ? "active" : ""}`}
                            onClick={() => updateFilter("subcategory_id", null)}
                        >
                            Tất cả
                        </button>
                        {subcategories.map(sub => (
                            <button
                                key={sub.subcategory_id}
                                className={`cat-pill ${Number(filters.subcategory_id) === Number(sub.subcategory_id) ? "active" : ""}`}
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
                        <div className="fas-empty-state">
                            <div className="fas-empty-icon">⚠️</div>
                            <h3>Lỗi kết nối</h3>
                            <p>{error}</p>
                        </div>
                    )}

                    {loading && !error && (
                        <div className={`fas-product-grid ${viewMode === "list" ? "list-mode" : ""}`}>
                            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
                        </div>
                    )}

                    {!loading && !error && cards.length === 0 && (
                        <div className="fas-empty-state">
                            <div className="fas-empty-icon"><i className="bi bi-search"></i></div>
                            <h3>Không tìm thấy sản phẩm</h3>
                            <p>Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
                        </div>
                    )}

                    {!loading && !error && cards.length > 0 && (
                        <div className={`fas-product-grid ${viewMode === "list" ? "list-mode" : ""}`}>
                            {cards.map(p => (
                                <ProductCard
                                    key={p.id} p={p}
                                    onBuy={openBuyModal}
                                    onRent={openRentModal}
                                    onWish={toggleWish}
                                    wished={wished.includes(p.id)}
                                />
                            ))}
                        </div>
                    )}

                    {!loading && pagination.totalPages > 1 && (
                        <div className="fas-pagination">
                            <button
                                className="fas-page-btn"
                                disabled={pagination.page <= 1}
                                onClick={() => setPage(pagination.page - 1)}
                            >
                                ‹ Trước
                            </button>
                            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                                .filter(n => Math.abs(n - pagination.page) <= 2)
                                .map(n => (
                                    <button
                                        key={n}
                                        className={`fas-page-btn ${n === pagination.page ? "active" : ""}`}
                                        onClick={() => setPage(n)}
                                    >
                                        {n}
                                    </button>
                                ))
                            }
                            <button
                                className="fas-page-btn"
                                disabled={pagination.page >= pagination.totalPages}
                                onClick={() => setPage(pagination.page + 1)}
                            >
                                Sau ›
                            </button>
                        </div>
                    )}
                </main>
            </div>

            {/*  Modals  */}
            {modal?.type === "buy" && (
                <BuyModal
                    product={modal.product}
                    onClose={closeModal}
                    onConfirm={handleConfirmBuy}
                    submitting={submitting}
                    error={orderError}
                />
            )}
            {modal?.type === "rent" && (
                <RentModal
                    product={modal.product}
                    onClose={closeModal}
                    onConfirm={handleConfirmRent}
                    submitting={submitting}
                    error={orderError}
                />
            )}

            {toast && <Toast msg={toast} onDone={() => setToast("")} />}

            <Footer />
        </div>
    );
}