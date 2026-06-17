import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import orderService from "../services/orderService";
import "./Orders.css";

/*  Helpers  */
const formatPrice = (v) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(v);

const formatDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("vi-VN", {
        day: "2-digit", month: "2-digit", year: "numeric",
    });
};

const TYPE_LABEL = { buy: "Mua", rent: "Thuê" };
const TYPE_CLASS = { buy: "badge-buy", rent: "badge-rent" };

/*  Tab filters  */
const TABS = [
    { key: "all",  label: "Tất cả" },
    { key: "buy",  label: "Mua"    },
    { key: "rent", label: "Thuê"   },
];

export default function Orders() {
    const navigate = useNavigate();
    const [orders,      setOrders]      = useState([]);
    const [loading,     setLoading]     = useState(true);
    const [error,       setError]       = useState(null);
    const [tab,         setTab]         = useState("all");
    const [expandedId,  setExpandedId]  = useState(null); 

    /*  Fetch đơn hàng  */
    const fetchOrders = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await orderService.getMyOrders();
            setOrders(res.data.data || []);
        } catch (err) {
            if (err.response?.status === 401) {
                navigate("/login");
            } else {
                setError("Không thể tải đơn hàng. Vui lòng thử lại.");
            }
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    /*  Lọc theo tab  */
    const displayed = tab === "all"
        ? orders
        : orders.filter((o) => o.order_type === tab);

    /*  Toggle chi tiết  */
    const toggleDetail = (id) =>
        setExpandedId((prev) => (prev === id ? null : id));

    return (
        <>
            <Navbar />
            <main className="orders-page">
                <div className="orders-container">

                    {/*  Header  */}
                    <div className="orders-header">
                        <button className="back-btn" onClick={() => navigate(-1)}>
                            <i className="bi bi-arrow-left"></i>
                        </button>
                        <div>
                            <h1 className="orders-title">Đơn hàng của tôi</h1>
                            <p className="orders-sub">
                                {loading ? "Đang tải…" : `${orders.length} đơn hàng`}
                            </p>
                        </div>
                    </div>

                    {/*  Tabs  */}
                    <div className="orders-tabs">
                        {TABS.map((t) => (
                            <button
                                key={t.key}
                                className={`tab-btn ${tab === t.key ? "active" : ""}`}
                                onClick={() => { setTab(t.key); setExpandedId(null); }}
                            >
                                {t.label}
                                {t.key !== "all" && (
                                    <span className="tab-count">
                                        {orders.filter((o) => o.order_type === t.key).length}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    {/*  States  */}
                    {loading && (
                        <div className="orders-state">
                            <div className="spinner"></div>
                            <p>Đang tải đơn hàng…</p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="orders-state error">
                            <i className="bi bi-exclamation-circle"></i>
                            <p>{error}</p>
                            <button className="retry-btn" onClick={fetchOrders}>Thử lại</button>
                        </div>
                    )}

                    {!loading && !error && displayed.length === 0 && (
                        <div className="orders-state empty">
                            <i className="bi bi-box-seam"></i>
                            <p>Chưa có đơn hàng nào{tab !== "all" ? ` loại "${TABS.find(t=>t.key===tab)?.label}"` : ""}.</p>
                            <button className="shop-btn" onClick={() => navigate("/fashion")}>
                                Khám phá sản phẩm
                            </button>
                        </div>
                    )}

                    {/*  Danh sách đơn  */}
                    {!loading && !error && displayed.length > 0 && (
                        <div className="orders-list">
                            {displayed.map((order) => {
                                const isOpen = expandedId === order.order_id;
                                const items  = order.items || [];

                                return (
                                    <div
                                        key={order.order_id}
                                        className={`order-card ${isOpen ? "expanded" : ""}`}
                                    >
                                        {/*  Card header  */}
                                        <div
                                            className="order-card-header"
                                            onClick={() => toggleDetail(order.order_id)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => e.key === "Enter" && toggleDetail(order.order_id)}
                                        >
                                            <div className="order-meta">
                                                <span className="order-id">#{order.order_id}</span>
                                                <span className={`type-badge ${TYPE_CLASS[order.order_type]}`}>
                                                    {TYPE_LABEL[order.order_type]}
                                                </span>
                                            </div>

                                            <div className="order-info-row">
                                                <div className="order-info-item">
                                                    <span className="info-label">
                                                        <i className="bi bi-calendar3"></i> Ngày đặt
                                                    </span>
                                                    <span className="info-value">{formatDate(order.created_at)}</span>
                                                </div>
                                                <div className="order-info-item">
                                                    <span className="info-label">
                                                        <i className="bi bi-bag"></i> Sản phẩm
                                                    </span>
                                                    <span className="info-value">{items.length} món</span>
                                                </div>
                                                <div className="order-info-item">
                                                    <span className="info-label">
                                                        <i className="bi bi-cash-stack"></i> Tổng tiền
                                                    </span>
                                                    <span className="info-value price">{formatPrice(order.total_price)}</span>
                                                </div>
                                            </div>

                                            <i className={`bi bi-chevron-${isOpen ? "up" : "down"} chevron-icon`}></i>
                                        </div>

                                        {/*  Chi tiết sản phẩm  */}
                                        {isOpen && (
                                            <div className="order-detail">
                                                {/* Địa chỉ */}
                                                {order.address_receive && (
                                                    <div className="detail-address">
                                                        <i className="bi bi-geo-alt"></i>
                                                        <span>{order.address_receive}</span>
                                                    </div>
                                                )}

                                                {/* Items */}
                                                <div className="detail-items">
                                                    {items.map((item) => (
                                                        <div key={item.order_item_id} className="detail-item">
                                                            <div className="item-img-wrap">
                                                                {item.product?.image_url ? (
                                                                    <img
                                                                        src={item.product.image_url}
                                                                        alt={item.product.product_name}
                                                                        className="item-img"
                                                                        onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
                                                                    />
                                                                ) : null}
                                                                <div className="item-img-fallback" style={{ display: item.product?.image_url ? "none" : "flex" }}>
                                                                    <i className="bi bi-image"></i>
                                                                </div>
                                                            </div>

                                                            <div className="item-body">
                                                                <p className="item-name">
                                                                    {item.product?.product_name || "Sản phẩm"}
                                                                </p>
                                                                <div className="item-tags">
                                                                    {item.variant?.size  && <span className="tag">Size: {item.variant.size}</span>}
                                                                    {item.variant?.color && <span className="tag">Màu: {item.variant.color}</span>}
                                                                    <span className={`tag tag-type ${TYPE_CLASS[item.item_type]}`}>
                                                                        {TYPE_LABEL[item.item_type]}
                                                                    </span>
                                                                </div>
                                                                {item.item_type === "rent" && item.rent_start_date && (
                                                                    <p className="item-rent-dates">
                                                                        <i className="bi bi-calendar-range"></i>
                                                                        {formatDate(item.rent_start_date)} → {formatDate(item.rent_end_date)}
                                                                    </p>
                                                                )}
                                                            </div>

                                                            <div className="item-right">
                                                                <span className="item-qty">x{item.quantity}</span>
                                                                <span className="item-price">{formatPrice(item.total_price)}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Tổng */}
                                                <div className="detail-footer">
                                                    <span>Tổng thanh toán</span>
                                                    <span className="detail-total">{formatPrice(order.total_price)}</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                </div>
            </main>
        </>
    );
}