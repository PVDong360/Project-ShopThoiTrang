import { useEffect, useReducer, useRef, useState } from "react";
import sellerService from "../../services/sellerService";
import "./SellerAddProduct.css";

const fmt = (n) =>
    n ? new Intl.NumberFormat("vi-VN").format(n) : "";
 
const INIT = {
    product_name:   "",
    description:    "",
    subcategory_id: "",
    base_price:     "",
    rent_price:     "",
    is_rentable:    false,
    image_url:      "",
};

const EMPTY_VARIANT = { size: "", color: "", material: "", price: "", stock_quantity: "" };

function formReducer(state, action) {
    switch (action.type) {
        case "SET":   return { ...state, [action.field]: action.value };
        case "LOAD":  return { ...action.payload };
        case "RESET": return INIT;
        default:      return state;
    }
}

export default function SellerAddProduct() {
    const [form, dispatch]       = useReducer(formReducer, INIT);
    const [variants,   setVariants]   = useState([{ ...EMPTY_VARIANT }]);
    const [subcats,    setSubcats]    = useState([]);
    const [imgPreview, setImgPreview] = useState("");
    const [uploading,  setUploading]  = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [toast,      setToast]      = useState(null);
    const [products,   setProducts]   = useState([]);
    const [loadingList, setLoadingList] = useState(true);
    const [editId,     setEditId]     = useState(null);
    const fileRef = useRef();
    const formRef = useRef();

    useEffect(() => {
        sellerService.getSubcategories()
            .then(r => setSubcats(r.data.data))
            .catch(() => {});
        loadProducts();
    }, []);

    const loadProducts = () => {
        setLoadingList(true);
        sellerService.getProducts()
            .then(r => setProducts(r.data.data))
            .catch(() => {})
            .finally(() => setLoadingList(false));
    };

    const showToast = (type, msg) => {
        setToast({ type, msg });
        setTimeout(() => setToast(null), 3500);
    };

    // Load edit form
    const handleEdit = (p) => {
        setEditId(p.product_id);
        dispatch({
            type: "LOAD",
            payload: {
                product_name:   p.product_name   ?? "",
                description:    p.description    ?? "",
                subcategory_id: p.subcategory_id ?? "",
                base_price:     p.base_price     ?? "",
                rent_price:     p.rent_price     ?? "",
                is_rentable:    !!p.is_rentable,
                image_url:      p.image_url      ?? "",
            },
        });
        setImgPreview(p.image_url ?? "");
        setVariants(
            p.variants?.length
                ? p.variants.map(v => ({
                    size:           v.size           ?? "",
                    color:          v.color          ?? "",
                    material:       v.material       ?? "",
                    price:          v.price          ?? "",
                    stock_quantity: v.stock_quantity ?? "",
                }))
                : [{ ...EMPTY_VARIANT }]
        );
        setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    };

    const handleCancelEdit = () => {
        setEditId(null);
        dispatch({ type: "RESET" });
        setVariants([{ ...EMPTY_VARIANT }]);
        setImgPreview("");
    };

    // Upload ảnh 
    const handleImageChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        try {
            const fd = new FormData();
            fd.append("image", file);
            const res = await sellerService.uploadImage(fd, "products");
            const url = res.data.url;
            dispatch({ type: "SET", field: "image_url", value: url });
            setImgPreview(url);
        } catch {
            showToast("error", "Upload ảnh thất bại. Vui lòng thử lại.");
        } finally {
            setUploading(false);
        }
    };

    //  Variants 
    const setVariantField = (idx, field, value) => {
        setVariants(prev => prev.map((v, i) => i === idx ? { ...v, [field]: value } : v));
    };
    const addVariant    = () => setVariants(prev => [...prev, { ...EMPTY_VARIANT }]);
    const removeVariant = (idx) => setVariants(prev => prev.filter((_, i) => i !== idx));

    //  Submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.product_name.trim())
            return showToast("error", "Vui lòng nhập tên sản phẩm.");
        if (!form.image_url)
            return showToast("error", "Vui lòng tải ảnh sản phẩm.");
        if (!form.base_price || isNaN(Number(form.base_price)))
            return showToast("error", "Giá bán không hợp lệ.");

        setSubmitting(true);
        try {
            const payload = {
                ...form,
                base_price:     Number(form.base_price),
                rent_price:     form.rent_price ? Number(form.rent_price) : null,
                subcategory_id: form.subcategory_id || null,
                variants: variants
                    .filter(v => v.stock_quantity !== "" || v.size || v.color)
                    .map(v => ({
                        ...v,
                        price:          v.price ? Number(v.price) : Number(form.base_price),
                        stock_quantity: Number(v.stock_quantity) || 0,
                    })),
            };

            if (editId) {
                await sellerService.updateProduct(editId, payload);
                showToast("success", "Cập nhật sản phẩm thành công!");
                setEditId(null);
            } else {
                await sellerService.createProduct(payload);
                showToast("success", "Đăng sản phẩm thành công!");
            }

            dispatch({ type: "RESET" });
            setVariants([{ ...EMPTY_VARIANT }]);
            setImgPreview("");
            loadProducts();
        } catch (err) {
            showToast("error", err.response?.data?.message || (editId ? "Cập nhật thất bại." : "Đăng thất bại."));
        } finally {
            setSubmitting(false);
        }
    };

    //  Xóa 
    const handleDelete = async (id) => {
        if (!window.confirm("Xóa sản phẩm này?")) return;
        try {
            await sellerService.deleteProduct(id);
            showToast("success", "Đã xóa sản phẩm.");
            if (editId === id) handleCancelEdit();
            loadProducts();
        } catch {
            showToast("error", "Xóa thất bại.");
        }
    };

    //  Nhóm subcategory theo category 
    const grouped = subcats.reduce((acc, s) => {
        const cat = s.category?.category_name ?? "Khác";
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(s);
        return acc;
    }, {});

    return (
        <div className="sap-page">
            {/* Toast */}
            {toast && (
                <div className={`sap-toast sap-toast--${toast.type}`}>
                    <i className={`bi ${toast.type === "success" ? "bi-check-circle" : "bi-x-circle"}`}></i>
                    {toast.msg}
                </div>
            )}

            <div className="sap-layout">
                {/*  FORM  */}
                <form className="sap-form" onSubmit={handleSubmit} ref={formRef}>
                    <div className="sap-form-title-row">
                        <h2 className="sap-form-title">
                            <i className={`bi ${editId ? "bi-pencil-square" : "bi-plus-square"}`}></i>
                            {editId ? "Chỉnh sửa sản phẩm" : "Đăng sản phẩm mới"}
                        </h2>
                        {editId && (
                            <button type="button" className="sap-cancel-edit-btn" onClick={handleCancelEdit}>
                                <i className="bi bi-x-lg"></i> Hủy chỉnh sửa
                            </button>
                        )}
                    </div>

                    {/*  Ảnh  */}
                    <div className="sap-img-section">
                        <div
                            className={`sap-img-drop ${imgPreview ? "has-img" : ""}`}
                            onClick={() => fileRef.current?.click()}
                        >
                            {imgPreview ? (
                                <img src={imgPreview} alt="preview" className="sap-img-preview" />
                            ) : (
                                <>
                                    <i className="bi bi-cloud-upload"></i>
                                    <span>{uploading ? "Đang tải ảnh..." : "Nhấn để tải ảnh sản phẩm"}</span>
                                    <span className="sap-img-hint">JPG, PNG, WEBP — tối đa 5MB</span>
                                </>
                            )}
                            {uploading && <div className="sap-img-overlay"><div className="sap-spin" /></div>}
                        </div>
                        <input
                            ref={fileRef} type="file" hidden
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={handleImageChange}
                        />
                        {imgPreview && (
                            <button
                                type="button" className="sap-img-remove"
                                onClick={() => { setImgPreview(""); dispatch({ type: "SET", field: "image_url", value: "" }); }}
                            >
                                <i className="bi bi-trash3"></i> Đổi ảnh
                            </button>
                        )}
                    </div>

                    {/*  Thông tin  */}
                    <div className="sap-field">
                        <label className="sap-label">Tên sản phẩm <span>*</span></label>
                        <input
                            className="sap-input" type="text"
                            placeholder="VD: Trang phục Cosplay Naruto"
                            value={form.product_name}
                            onChange={e => dispatch({ type: "SET", field: "product_name", value: e.target.value })}
                        />
                    </div>

                    <div className="sap-field">
                        <label className="sap-label">Danh mục</label>
                        <select
                            className="sap-input"
                            value={form.subcategory_id}
                            onChange={e => dispatch({ type: "SET", field: "subcategory_id", value: e.target.value })}
                        >
                            <option value="">— Chọn danh mục —</option>
                            {Object.entries(grouped).map(([cat, subs]) => (
                                <optgroup key={cat} label={cat}>
                                    {subs.map(s => (
                                        <option key={s.subcategory_id} value={s.subcategory_id}>
                                            {s.subcategory_name}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                    </div>

                    <div className="sap-field">
                        <label className="sap-label">Mô tả</label>
                        <textarea
                            className="sap-input sap-textarea"
                            placeholder="Mô tả chi tiết về sản phẩm..."
                            rows={4}
                            value={form.description}
                            onChange={e => dispatch({ type: "SET", field: "description", value: e.target.value })}
                        />
                    </div>

                    {/*  Giá  */}
                    <div className="sap-row">
                        <div className="sap-field">
                            <label className="sap-label">Giá bán (VNĐ) <span>*</span></label>
                            <input
                                className="sap-input" type="number" min="0" step="1000"
                                placeholder="VD: 850000"
                                value={form.base_price}
                                onChange={e => dispatch({ type: "SET", field: "base_price", value: e.target.value })}
                            />
                            {form.base_price && (
                                <div className="sap-price-hint">{fmt(form.base_price)} đ</div>
                            )}
                        </div>

                        <div className="sap-field">
                            <div className="sap-rentable-row">
                                <label className="sap-label">Cho thuê</label>
                                <label className="sap-switch">
                                    <input
                                        type="checkbox" checked={form.is_rentable}
                                        onChange={e => dispatch({ type: "SET", field: "is_rentable", value: e.target.checked })}
                                    />
                                    <span className="sap-switch-track" />
                                </label>
                            </div>
                            {form.is_rentable && (
                                <>
                                    <input
                                        className="sap-input" type="number" min="0" step="1000"
                                        placeholder="Giá thuê / ngày"
                                        value={form.rent_price}
                                        onChange={e => dispatch({ type: "SET", field: "rent_price", value: e.target.value })}
                                    />
                                    {form.rent_price && (
                                        <div className="sap-price-hint">{fmt(form.rent_price)} đ / ngày</div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    {/*  Biến thể  */}
                    <div className="sap-variants-section">
                        <div className="sap-variants-header">
                            <span className="sap-label">Biến thể sản phẩm</span>
                            <button type="button" className="sap-add-variant-btn" onClick={addVariant}>
                                <i className="bi bi-plus"></i> Thêm biến thể
                            </button>
                        </div>

                        {variants.map((v, idx) => (
                            <div key={idx} className="sap-variant-row">
                                <div className="sap-variant-num">{idx + 1}</div>
                                <input className="sap-input sap-variant-input" placeholder="Size (S/M/L…)"
                                    value={v.size} onChange={e => setVariantField(idx, "size", e.target.value)} />
                                <input className="sap-input sap-variant-input" placeholder="Màu"
                                    value={v.color} onChange={e => setVariantField(idx, "color", e.target.value)} />
                                <input className="sap-input sap-variant-input" placeholder="Chất liệu"
                                    value={v.material} onChange={e => setVariantField(idx, "material", e.target.value)} />
                                <input className="sap-input sap-variant-input" type="number" placeholder="Giá"
                                    value={v.price} onChange={e => setVariantField(idx, "price", e.target.value)} />
                                <input className="sap-input sap-variant-input" type="number" placeholder="Tồn kho"
                                    value={v.stock_quantity} onChange={e => setVariantField(idx, "stock_quantity", e.target.value)} />
                                {variants.length > 1 && (
                                    <button type="button" className="sap-remove-variant" onClick={() => removeVariant(idx)}>
                                        <i className="bi bi-trash3"></i>
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    <button type="submit" className={`sap-submit-btn ${editId ? "edit-mode" : ""}`} disabled={submitting || uploading}>
                        {submitting
                            ? <><div className="sap-spin" /> {editId ? "Đang lưu..." : "Đang đăng..."}</>
                            : editId
                                ? <><i className="bi bi-check2-circle"></i> Lưu thay đổi</>
                                : <><i className="bi bi-send"></i> Đăng sản phẩm</>
                        }
                    </button>
                </form>

                {/* danh sách sp */}
                <div className="sap-list-panel">
                    <h2 className="sap-form-title">
                        <i className="bi bi-grid"></i> Sản phẩm của tôi
                    </h2>

                    {loadingList ? (
                        <div className="sap-list-loading">
                            <div className="sap-spin" /> Đang tải...
                        </div>
                    ) : products.length === 0 ? (
                        <div className="sap-list-empty">
                            <i className="bi bi-bag-x"></i>
                            <p>Chưa có sản phẩm nào.</p>
                        </div>
                    ) : (
                        <div className="sap-product-grid">
                            {products.map(p => (
                                <div
                                    key={p.product_id}
                                    className={`sap-product-card ${editId === p.product_id ? "editing" : ""}`}
                                >
                                    <img
                                        src={p.image_url}
                                        alt={p.product_name}
                                        className="sap-product-card-img"
                                        onError={e => { e.target.src = "https://placehold.co/200x200/160d24/8b7fa8?text=?"; }}
                                    />
                                    <div className="sap-product-card-body">
                                        <div className="sap-product-card-name">{p.product_name}</div>
                                        <div className="sap-product-card-sub">
                                            {p.subcategory?.subcategory_name ?? "—"}
                                        </div>
                                        <div className="sap-product-card-price">
                                            {new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(p.base_price)}
                                        </div>
                                        <div className="sap-product-card-footer">
                                            <span className={`sap-badge ${p.is_active ? "active" : "inactive"}`}>
                                                {p.is_active ? "Đang bán" : "Ẩn"}
                                            </span>
                                            {p.is_rentable && (
                                                <span className="sap-badge rent">Cho thuê</span>
                                            )}
                                            <div className="sap-card-actions">
                                                <button
                                                    className="sap-edit-btn"
                                                    onClick={() => handleEdit(p)}
                                                    title="Chỉnh sửa sản phẩm"
                                                >
                                                    <i className="bi bi-pencil"></i>
                                                </button>
                                                <button
                                                    className="sap-delete-btn"
                                                    onClick={() => handleDelete(p.product_id)}
                                                    title="Xóa sản phẩm"
                                                >
                                                    <i className="bi bi-trash3"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}