import { useEffect, useState } from "react";
import "./Home.css";
import cosplayBanner  from "../assets/cosplay-banner.webp";
import materialBanner from "../assets/material-banner.webp";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import productService from "../services/productService";

function resolveIcon(product) {
    if (product.is_rentable) return "bi-magic";
    const name = (product.product_name || "").toLowerCase();
    return "bi-bag";
}

const FASHION_COLOR  = { bg: "#f3e8ff", color: "#9333ea" };
const MATERIAL_COLOR = { bg: "#fef3c7", color: "#d97706" };

/** Format giá */
function formatPrice(product) {
    const price = Number(product.base_price);
    if (!price) return "Liên hệ";
    const formatted = price.toLocaleString("vi-VN") + "đ";
    if (product.is_rentable && product.rent_price) {
        return Number(product.rent_price).toLocaleString("vi-VN") + "đ/ngày";
    }
    return formatted;
}

//  ProductCard 

function ProductCard({ product, accent }) {
    const icon  = resolveIcon(product);
    const bg    = accent.bg;
    const color = accent.color;
    const price = formatPrice(product);
    const badge = product.is_rentable ? "Cho thuê"
                : product.is_new       ? "Mới"
                : null;

    const imageUrl = product.image_url
        ? productService.getImageUrl(product.image_url)
        : null;

    return (
        <div className="pcard">
            <div className="pcard-thumb" style={{ background: bg }}>
                {imageUrl ? (
                    <img
                        src={imageUrl}
                        alt={product.product_name}
                        className="pcard-img"
                        onError={e => { e.target.style.display = "none"; }}
                    />
                ) : (
                    <i className={`bi ${icon} pcard-icon`} style={{ color }}></i>
                )}
            </div>
            <div className="pcard-info">
                <div className="pcard-name">{product.product_name}</div>
                <div className="pcard-shop">
                </div>
                <div className="pcard-foot">
                    <span className="pcard-price" style={{ color }}>{price}</span>
                </div>
            </div>
        </div>
    );
}

//  Hook lấy 4 sản phẩm 
function useHomeProducts(categoryId) {
    const [products, setProducts] = useState([]);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);

        productService
            .getProducts({ category_id: categoryId, limit: 4, page: 1, sort: "newest" })
            .then(res => {
                if (!cancelled) setProducts(res.data.data || []);
            })
            .catch(() => {
                if (!cancelled) setError("Không thể tải sản phẩm.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => { cancelled = true; };
    }, [categoryId]);

    return { products, loading, error };
}

//  ProductSection
function ProductSection({ id, title, highlight, accent, categoryId, seeAllHref, className }) {
    const { products, loading, error } = useHomeProducts(categoryId);

    return (
        <section className={`section ${className || ""}`} id={id}>
            <div className="section-inner">
                <div className="section-header">
                    <h3 className="section-title">
                        <span>{highlight}</span> {title}
                    </h3>
                    <a href={seeAllHref} className="see-all">
                        Xem tất cả <i className="bi bi-arrow-right"></i>
                    </a>
                </div>

                {loading && (
                    <div className="product-loading">
                        <i className="bi bi-hourglass-split"></i> Đang tải sản phẩm…
                    </div>
                )}

                {error && (
                    <div className="product-error">
                        <i className="bi bi-exclamation-circle"></i> {error}
                    </div>
                )}

                {!loading && !error && products.length === 0 && (
                    <div className="product-empty">
                        <i className="bi bi-inbox"></i> Chưa có sản phẩm.
                    </div>
                )}

                {!loading && !error && products.length > 0 && (
                    <div className="product-grid">
                        {products.map(p => (
                            <ProductCard key={p.product_id} product={p} accent={accent} />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

const EVENTS = [
    { id:1, day:"31", month:"OCT", name:"Lễ hội hóa trang Halloween 2026", location:"Nhà Văn Hóa Q.1, TP.HCM", tag:"Hóa trang", color:"#7c3aed" },
    { id:2, day:"15", month:"NOV", name:"Vietnam Fashion Week 2026",        location:"Trung tâm Hội chợ, Hà Nội",  tag:"Triển lãm",  color:"#2563eb" },
];

//Main Home 

export default function Home() {
    return (
        <div className="home-page">

            {/* NAVBAR */}
            <Navbar />

            {/* HERO */}
            <section className="hero" id="home">
                <div className="hero-panel hero-fashion"
                    style={{
                        backgroundImage: `url(${cosplayBanner})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center"
                    }}>
                    <div className="hero-overlay" />
                    <div className="hero-content">
                        <span className="hero-badge">Bộ sưu tập mới</span>
                        <h2>Thời trang cao cấp</h2>
                        <p>Khám phá xu hướng Thu Đông 2026</p>
                        <button className="hero-btn"
                            onClick={() => document.getElementById("fashion")?.scrollIntoView({ behavior:"smooth" })}>
                            Vào thời trang <i className="bi bi-arrow-right"></i>
                        </button>
                    </div>
                </div>
                <div className="hero-panel hero-material"
                    style={{
                        backgroundImage: `url(${materialBanner})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center"
                    }}>
                    <div className="hero-overlay" />
                    <div className="hero-content">
                        <span className="hero-badge badge-blue">Vật liệu chất lượng</span>
                        <h2>Vải &amp; Phụ kiện may</h2>
                        <p>Vải lụa, cotton, len và phụ kiện thiết kế</p>
                        <button className="hero-btn btn-blue"
                            onClick={() => document.getElementById("material")?.scrollIntoView({ behavior:"smooth" })}>
                            Vào vật liệu <i className="bi bi-arrow-right"></i>
                        </button>
                    </div>
                </div>
            </section>

            {/* TRUST STRIP */}
            <div className="trust-strip">
                {[
                    { icon:"bi-truck",        text:"Giao hàng toàn quốc" },
                    { icon:"bi-shield-check", text:"Bảo vệ người mua"    },
                    { icon:"bi-headset",      text:"Hỗ trợ 24/7"          },
                    { icon:"bi-credit-card",  text:"Thanh toán bảo mật"   },
                ].map(t => (
                    <div className="trust-item" key={t.text}>
                        <i className={`bi ${t.icon}`}></i> {t.text}
                    </div>
                ))}
            </div>

            {/* FASHION */}
            <ProductSection
                id="fashion"
                highlight="Thời trang"
                title="nổi bật"
                accent={FASHION_COLOR}
                categoryId={1}
                seeAllHref="/fashion"
            />

            {/* MATERIAL */}
            <ProductSection
                id="material"
                highlight="Vật liệu"
                title="thiết kế"
                accent={MATERIAL_COLOR}
                categoryId={2}
                seeAllHref="/material"
                className="section-alt"
            />

            {/* EVENTS */}
            <section className="section" id="events">
                <div className="section-inner">
                    <div className="section-header">
                        <h3 className="section-title"><span>Sự kiện</span> sắp diễn ra</h3>
                        <a href="#events" className="see-all">Xem tất cả <i className="bi bi-arrow-right"></i></a>
                    </div>
                    <div className="event-grid">
                        {EVENTS.map(e => (
                            <div className="event-card" key={e.id}>
                                <div className="event-date" style={{ background: e.color }}>
                                    <span className="event-day">{e.day}</span>
                                    <span className="event-month">{e.month}</span>
                                </div>
                                <div className="event-info">
                                    <div className="event-name">{e.name}</div>
                                    <div className="event-loc">
                                        <i className="bi bi-geo-alt"></i> {e.location}
                                    </div>
                                    <span className="event-tag"
                                        style={{ color: e.color, borderColor: e.color+"44", background: e.color+"11" }}>
                                        {e.tag}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
            <Footer />
        </div>
    );
}