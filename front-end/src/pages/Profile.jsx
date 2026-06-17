import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import authService from "../services/authService";
import "./Profile.css";

const ROLE_LABELS = { 1: "Khách hàng", 2: "Người bán"};

/*  nhỏ gọn: toast tự biến mất  */
function Toast({ msg, type, onClose }) {
    useEffect(() => {
        if (!msg) return;
        const t = setTimeout(onClose, 3500);
        return () => clearTimeout(t);
    }, [msg, onClose]);
    if (!msg) return null;
    return (
        <div className={`pf-toast pf-toast-${type}`}>
            <i className={`bi ${type === "success" ? "bi-check-circle" : "bi-exclamation-circle"}`}></i>
            {msg}
        </div>
    );
}

export default function Profile() {
    const navigate  = useNavigate();
    const fileRef   = useRef(null);

    /*  state chung  */
    const [user,    setUser]    = useState(null);
    const [loading, setLoading] = useState(true);
    const [toast,   setToast]   = useState({ msg: "", type: "success" });

    /*  form hồ sơ  */
    const [form,   setForm]   = useState({ full_name: "", phone: "", gender: "", date_of_birth: "" });
    const [saving, setSaving] = useState(false);

    /*  avatar  */
    const [avatarPreview, setAvatarPreview] = useState(null);
    const [avatarFile,    setAvatarFile]    = useState(null);
    const [avatarSaving,  setAvatarSaving]  = useState(false);

    /*  đổi mật khẩu  */
    const [pwForm,   setPwForm]   = useState({ current_password: "", new_password: "", confirm_password: "" });
    const [pwSaving, setPwSaving] = useState(false);
    const [showPw,   setShowPw]   = useState({ cur: false, nw: false, cf: false });

    /*  chuyển vai trò  */
    const [roleSaving, setRoleSaving] = useState(false);
    const [roleModal,  setRoleModal]  = useState(false);

    /*  helper toast  */
    const showToast = (msg, type = "success") => setToast({ msg, type });

    /*  load user  */
    useEffect(() => {
        const token = localStorage.getItem("cst_token");
        if (!token) { navigate("/login"); return; }
        (async () => {
            try {
                const res = await authService.getMe();
                const u = res.data.data;
                setUser(u);
                setForm({
                    full_name:     u.fullName     || "",
                    phone:         u.phone        || "",
                    gender:        u.gender       || "",
                    date_of_birth: u.dateOfBirth  ? u.dateOfBirth.slice(0, 10) : "",
                });
            } catch {
                showToast("Không thể tải hồ sơ. Vui lòng thử lại.", "error");
            } finally {
                setLoading(false);
            }
        })();
    }, [navigate]);

    /*  sync localStorage  */
    const syncLocal = (updated) => {
        const stored = JSON.parse(localStorage.getItem("cst_user") || "{}");
        localStorage.setItem("cst_user", JSON.stringify({ ...stored, ...updated }));
    };

    /*1 LƯU HỒ SƠ  */
    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        if (!form.full_name.trim()) { showToast("Họ tên không được để trống.", "error"); return; }
        setSaving(true);
        try {
            const res = await authService.updateProfile(form);
            const updated = res.data.data;
            setUser(updated);
            syncLocal(updated);
            showToast("Cập nhật hồ sơ thành công!");
        } catch (err) {
            showToast(err.response?.data?.message || "Cập nhật thất bại.", "error");
        } finally {
            setSaving(false);
        }
    };

    /*2 AVATAR  */
    const handleAvatarChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { showToast("Ảnh tối đa 5 MB.", "error"); return; }
        setAvatarFile(file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleAvatarUpload = async () => {
        if (!avatarFile) return;
        setAvatarSaving(true);
        try {
            const fd = new FormData();
            fd.append("avatar", avatarFile);
            const res = await authService.updateAvatar(fd);
            const updated = res.data.data;
            setUser(updated);
            syncLocal(updated);
            setAvatarFile(null);
            showToast("Cập nhật avatar thành công!");
        } catch (err) {
            showToast(err.response?.data?.message || "Upload ảnh thất bại.", "error");
        } finally {
            setAvatarSaving(false);
        }
    };

    const cancelAvatar = () => {
        setAvatarFile(null);
        setAvatarPreview(null);
        if (fileRef.current) fileRef.current.value = "";
    };

    /*3 ĐỔI MẬT KHẨU  */
    const handlePwChange = (e) => setPwForm({ ...pwForm, [e.target.name]: e.target.value });

    const handlePwSubmit = async (e) => {
        e.preventDefault();
        if (!pwForm.new_password || pwForm.new_password.length < 8) {
            showToast("Mật khẩu mới phải có ít nhất 8 ký tự.", "error"); return;
        }
        if (pwForm.new_password !== pwForm.confirm_password) {
            showToast("Mật khẩu xác nhận không khớp.", "error"); return;
        }
        setPwSaving(true);
        try {
            await authService.changePassword({
                current_password: pwForm.current_password,
                new_password:     pwForm.new_password,
            });
            setPwForm({ current_password: "", new_password: "", confirm_password: "" });
            showToast("Đổi mật khẩu thành công!");
        } catch (err) {
            showToast(err.response?.data?.message || "Đổi mật khẩu thất bại.", "error");
        } finally {
            setPwSaving(false);
        }
    };

    /*4 CHUYỂN VAI TRÒ SANG NGƯỜI BÁN  */
    const handleSwitchToSeller = async () => {
        setRoleSaving(true);
        try {
            const res = await authService.switchToSeller();
            const updated = res.data.data;
            setUser(updated);
            syncLocal(updated);
            setRoleModal(false);
            showToast("Chúc mừng! Bạn đã trở thành Người bán.");
        } catch (err) {
            showToast(err.response?.data?.message || "Chuyển vai trò thất bại.", "error");
        } finally {
            setRoleSaving(false);
        }
    };

    /*  RENDER  */
    if (loading) {
        return (
            <div className="pf-page">
                <Navbar />
                <div className="pf-loading">
                    <div className="pf-spinner"></div>
                    <p>Đang tải hồ sơ…</p>
                </div>
                <Footer />
            </div>
        );
    }

    const displayAvatar = avatarPreview || user?.avatarUrl;
    const initials      = user?.fullName?.charAt(0).toUpperCase();

    return (
        <div className="pf-page">
            <Navbar />

            <Toast msg={toast.msg} type={toast.type} onClose={() => setToast({ msg: "", type: "success" })} />

            <main className="pf-container">

                {/*  Sidebar  */}
                <aside className="pf-sidebar">
                    <div className="pf-avatar-wrap">
                        <div className="pf-avatar">
                            {displayAvatar
                                ? <img src={displayAvatar} alt="avatar" className="pf-avatar-img" />
                                : <span>{initials}</span>
                            }
                            <button
                                className="pf-avatar-edit"
                                title="Đổi ảnh đại diện"
                                onClick={() => fileRef.current?.click()}
                            >
                                <i className="bi bi-camera-fill"></i>
                            </button>
                        </div>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            style={{ display: "none" }}
                            onChange={handleAvatarChange}
                        />

                        {avatarFile && (
                            <div className="pf-avatar-actions">
                                <button
                                    className="pf-btn-outline pf-btn-sm"
                                    onClick={cancelAvatar}
                                    disabled={avatarSaving}
                                >
                                    Hủy
                                </button>
                                <button
                                    className="pf-btn-primary pf-btn-sm"
                                    onClick={handleAvatarUpload}
                                    disabled={avatarSaving}
                                >
                                    {avatarSaving
                                        ? <><span className="pf-spin"></span> Đang lưu…</>
                                        : <><i className="bi bi-cloud-upload"></i> Lưu ảnh</>
                                    }
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="pf-sidebar-info">
                        <p className="pf-sidebar-name">{user?.fullName}</p>
                        <p className="pf-sidebar-email">{user?.email}</p>
                        <span className="pf-role-badge">
                            {ROLE_LABELS[user?.role_id] || "Khách hàng"}
                        </span>
                    </div>

                    {/* Nút chuyển sang Người bán */}
                    {user?.role_id === 1 && (
                        <button
                            className="pf-switch-seller-btn"
                            onClick={() => setRoleModal(true)}
                        >
                            <i className="bi bi-shop"></i>
                            Trở thành Người bán
                        </button>
                    )}
                </aside>

                {/*  Main content  */}
                <div className="pf-main">

                    {/*  Card 1: Hồ sơ cá nhân  */}
                    <section className="pf-card">
                        <h2 className="pf-card-title">
                            <i className="bi bi-person-vcard"></i> Thông tin cá nhân
                        </h2>

                        <form onSubmit={handleProfileSubmit}>
                            <div className="pf-grid">
                                <div className="pf-field">
                                    <label>Họ và tên</label>
                                    <input
                                        type="text" name="full_name"
                                        value={form.full_name}
                                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                                        placeholder="Nhập họ và tên"
                                    />
                                </div>

                                <div className="pf-field">
                                    <label>Email</label>
                                    <input type="email" value={user?.email || ""} disabled />
                                </div>

                                <div className="pf-field">
                                    <label>Số điện thoại</label>
                                    <input
                                        type="tel" name="phone"
                                        value={form.phone}
                                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                        placeholder="Nhập số điện thoại"
                                    />
                                </div>

                                <div className="pf-field">
                                    <label>Giới tính</label>
                                    <select
                                        name="gender" value={form.gender}
                                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                                    >
                                        <option value="">-- Chọn giới tính --</option>
                                        <option value="male">Nam</option>
                                        <option value="female">Nữ</option>
                                        <option value="other">Khác</option>
                                    </select>
                                </div>

                                <div className="pf-field">
                                    <label>Ngày sinh</label>
                                    <input
                                        type="date" name="date_of_birth"
                                        value={form.date_of_birth}
                                        onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                                    />
                                </div>
                            </div>

                            <button className="pf-btn-primary" type="submit" disabled={saving}>
                                {saving
                                    ? <><span className="pf-spin"></span> Đang lưu…</>
                                    : <><i className="bi bi-check2-circle"></i> Lưu thay đổi</>
                                }
                            </button>
                        </form>
                    </section>

                    {/*  Card 2: Đổi mật khẩu  */}
                    <section className="pf-card">
                        <h2 className="pf-card-title">
                            <i className="bi bi-shield-lock"></i> Đổi mật khẩu
                        </h2>

                        {/* Ẩn nếu login bằng mạng xã hội */}
                        {user?.authProvider !== "local" ? (
                            <p className="pf-note">
                                <i className="bi bi-info-circle"></i>
                                Tài khoản đăng nhập qua {user?.authProvider === "google" ? "Google" : "Facebook"} — bạn chưa có mật khẩu. Hãy liên hệ hỗ trợ nếu cần đặt mật khẩu.
                            </p>
                        ) : (
                            <form onSubmit={handlePwSubmit}>
                                <div className="pf-grid pf-grid-1col">

                                    <div className="pf-field">
                                        <label>Mật khẩu hiện tại</label>
                                        <div className="pf-pw-wrap">
                                            <input
                                                type={showPw.cur ? "text" : "password"}
                                                name="current_password"
                                                value={pwForm.current_password}
                                                onChange={handlePwChange}
                                                placeholder="Nhập mật khẩu hiện tại"
                                                autoComplete="current-password"
                                            />
                                            <button type="button" className="pf-pw-eye" onClick={() => setShowPw(s => ({ ...s, cur: !s.cur }))}>
                                                <i className={`bi bi-eye${showPw.cur ? "-slash" : ""}`}></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="pf-field">
                                        <label>Mật khẩu mới</label>
                                        <div className="pf-pw-wrap">
                                            <input
                                                type={showPw.nw ? "text" : "password"}
                                                name="new_password"
                                                value={pwForm.new_password}
                                                onChange={handlePwChange}
                                                placeholder="Ít nhất 8 ký tự"
                                                autoComplete="new-password"
                                            />
                                            <button type="button" className="pf-pw-eye" onClick={() => setShowPw(s => ({ ...s, nw: !s.nw }))}>
                                                <i className={`bi bi-eye${showPw.nw ? "-slash" : ""}`}></i>
                                            </button>
                                        </div>
                                        {pwForm.new_password && (
                                            <PasswordStrength pw={pwForm.new_password} />
                                        )}
                                    </div>

                                    <div className="pf-field">
                                        <label>Xác nhận mật khẩu mới</label>
                                        <div className="pf-pw-wrap">
                                            <input
                                                type={showPw.cf ? "text" : "password"}
                                                name="confirm_password"
                                                value={pwForm.confirm_password}
                                                onChange={handlePwChange}
                                                placeholder="Nhập lại mật khẩu mới"
                                                autoComplete="new-password"
                                            />
                                            <button type="button" className="pf-pw-eye" onClick={() => setShowPw(s => ({ ...s, cf: !s.cf }))}>
                                                <i className={`bi bi-eye${showPw.cf ? "-slash" : ""}`}></i>
                                            </button>
                                        </div>
                                        {pwForm.confirm_password && pwForm.new_password !== pwForm.confirm_password && (
                                            <p className="pf-field-hint pf-hint-error">
                                                <i className="bi bi-x-circle"></i> Mật khẩu không khớp
                                            </p>
                                        )}
                                        {pwForm.confirm_password && pwForm.new_password === pwForm.confirm_password && (
                                            <p className="pf-field-hint pf-hint-ok">
                                                <i className="bi bi-check-circle"></i> Mật khẩu khớp
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <button className="pf-btn-primary" type="submit" disabled={pwSaving}>
                                    {pwSaving
                                        ? <><span className="pf-spin"></span> Đang đổi…</>
                                        : <><i className="bi bi-key"></i> Đổi mật khẩu</>
                                    }
                                </button>
                            </form>
                        )}
                    </section>

                </div>
            </main>

            {/*  Modal xác nhận chuyển vai trò  */}
            {roleModal && (
                <div className="pf-modal-overlay" onClick={() => !roleSaving && setRoleModal(false)}>
                    <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="pf-modal-icon">
                            <i className="bi bi-shop"></i>
                        </div>
                        <h3 className="pf-modal-title">Trở thành Người bán?</h3>
                        <p className="pf-modal-desc">
                            Sau khi chuyển vai trò, bạn có thể đăng bán sản phẩm trên CST Shop. Vai trò không thể hoàn tác sau khi xác nhận.
                        </p>
                        <div className="pf-modal-actions">
                            <button
                                className="pf-btn-outline"
                                onClick={() => setRoleModal(false)}
                                disabled={roleSaving}
                            >
                                Hủy
                            </button>
                            <button
                                className="pf-btn-primary"
                                onClick={handleSwitchToSeller}
                                disabled={roleSaving}
                            >
                                {roleSaving
                                    ? <><span className="pf-spin"></span> Đang xử lý…</>
                                    : <><i className="bi bi-check2-circle"></i> Xác nhận</>
                                }
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}

/* kiểm tra độ mạnh mk  */
function PasswordStrength({ pw }) {
    const checks = [
        pw.length >= 8,
        /[A-Z]/.test(pw),
        /[0-9]/.test(pw),
        /[^A-Za-z0-9]/.test(pw),
    ];
    const score  = checks.filter(Boolean).length;
    const labels = ["Rất yếu", "Yếu", "Trung bình", "Mạnh", "Rất mạnh"];
    const colors = ["#f87171", "#fb923c", "#facc15", "#34d399", "#22c55e"];
    return (
        <div className="pf-pw-strength">
            <div className="pf-pw-bars">
                {[0, 1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="pf-pw-bar"
                        style={{ background: i < score ? colors[score] : "rgba(255,255,255,0.1)" }}
                    />
                ))}
            </div>
            <span style={{ color: colors[score], fontSize: 11 }}>{labels[score]}</span>
        </div>
    );
}