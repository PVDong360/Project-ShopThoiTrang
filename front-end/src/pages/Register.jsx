import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useRegister } from "../hooks/useRegister";
import GoogleButton   from "../components/GoogleButton";
import FacebookButton from "../components/FacebookButton";
import "./Register.css";

//  Step indicator 
function StepBar({ current }) {
    const steps = ["Vai trò", "Thông tin", "Xác thực"];
    return (
        <div className="step-bar">
            {steps.map((label, i) => {
                const n = i + 1;
                const done   = n < current;
                const active = n === current;
                return (
                    <div className="step-item" key={n}>
                        <div className={`step-circle ${done ? "done" : active ? "active" : "idle"}`}>
                            {done ? "✓" : n}
                        </div>
                        <span className={`step-label ${active ? "active" : ""}`}>{label}</span>
                        {i < 2 && <div className={`step-line ${done ? "done" : ""}`} />}
                    </div>
                );
            })}
        </div>
    );
}

//bước1: Chọn vai trò 
function StepRole({ role, setRole, onNext }) {
    const roles = [
        { value: "customer", icon: "bi-bag-heart", label: "Khách hàng",  desc: "Mua & thuê trang phục" },
        { value: "seller",   icon: "bi-shop", label: "Người bán",   desc: "Bán & cho thuê trang phục" },
    ];
    return (
        <div className="step-content">
            <h2 className="form-title">Chào mừng!</h2>
            <p className="form-sub">Bạn muốn tham gia với vai trò nào?</p>

            <div className="role-grid">
                {roles.map(r => (
                    <button
                        key={r.value}
                        className={`role-card ${role === r.value ? "active" : ""}`}
                        onClick={() => setRole(r.value)}
                        type="button"
                    >
                        <i className={`bi ${r.icon} role-icon`}></i>
                        <div>
                            <div className="role-label">{r.label}</div>
                            <div className="role-desc">{r.desc}</div>
                        </div>
                        {role === r.value && <i className="bi bi-check-circle-fill role-check"></i>}
                    </button>
                ))}
            </div>

            <button className="btn-primary" onClick={onNext} type="button">
                Tiếp tục →
            </button>

            <div className="divider"><span>hoặc đăng ký nhanh bằng</span></div>
            <div className="social-row">
                <GoogleButton   label="Google"   />
                <FacebookButton label="Facebook" />
            </div>
            <p className="login-hint">
                Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
            </p>
        </div>
    );
}

//bước2: Nhập thông tin 
function StepInfo({ onSubmit, loading, error }) {
    const [form, setForm] = useState({
        full_name: "", email: "", phone: "",
        password: "", confirm: "", gender: ""
    });
    const [showPw, setShowPw]       = useState(false);
    const [pwStrength, setPwStrength] = useState(0);
    const [fieldErrors, setFieldErrors] = useState({});

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    const checkPwStrength = (pw) => {
        let s = 0;
        if (pw.length >= 8)           s++;
        if (/[A-Z]/.test(pw))         s++;
        if (/[0-9]/.test(pw))         s++;
        if (/[^A-Za-z0-9]/.test(pw))  s++;
        setPwStrength(s);
    };

    const validate = () => {
        const errs = {};
        if (!form.full_name.trim()) errs.full_name = "Vui lòng nhập họ và tên.";
        if (!form.email.trim())     errs.email = "Vui lòng nhập email.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
            errs.email = "Email không hợp lệ.";
        if (!form.password)         errs.password = "Vui lòng nhập mật khẩu.";
        else if (form.password.length < 8)
            errs.password = "Mật khẩu tối thiểu 8 ký tự.";
        if (form.password !== form.confirm)
            errs.confirm = "Mật khẩu không khớp.";
        if (form.phone && !/^(0[3-9]\d{8})$/.test(form.phone.replace(/\s/g, "")))
            errs.phone = "Số điện thoại không hợp lệ (VD: 0912345678).";
        return errs;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const errs = validate();
        if (Object.keys(errs).length) { setFieldErrors(errs); return; }
        setFieldErrors({});
        const { confirm, ...rest } = form;
        onSubmit(rest);
    };

    const strengthLabel = ["", "Yếu", "Trung bình", "Khá mạnh", "Mạnh"];
    const strengthColor = ["", "#ef4444", "#f97316", "#facc15", "#22c55e"];

    return (
        <form className="step-content" onSubmit={handleSubmit} noValidate>
            <h2 className="form-title">Thông tin cá nhân</h2>
            <p className="form-sub">Nhập thông tin để tạo tài khoản của bạn</p>

            {error && <div className="alert alert-error">⚠️ {error}</div>}

            <div className="form-grid">
                {/* Họ và tên */}
                <div className="field span2">
                    <label>HỌ VÀ TÊN <span className="req">*</span></label>
                    <div className="input-wrap">
                        <i className="bi bi-person ico"></i>
                        <input
                            type="text"
                            placeholder="Nguyễn Văn An"
                            value={form.full_name}
                            onChange={e => set("full_name", e.target.value)}
                            className={fieldErrors.full_name ? "error" : form.full_name ? "valid" : ""}
                        />
                    </div>
                    {fieldErrors.full_name && <span className="field-err">{fieldErrors.full_name}</span>}
                </div>

                {/* Email */}
                <div className="field span2">
                    <label>EMAIL <span className="req">*</span></label>
                    <div className="input-wrap">
                        <i className="bi bi-envelope ico"></i>
                        <input
                            type="email"
                            placeholder="ban@email.com"
                            value={form.email}
                            onChange={e => set("email", e.target.value)}
                            className={fieldErrors.email ? "error" : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? "valid" : ""}
                        />
                    </div>
                    {fieldErrors.email && <span className="field-err">{fieldErrors.email}</span>}
                </div>

                {/* Phone */}
                <div className="field">
                    <label>SỐ ĐIỆN THOẠI</label>
                    <div className="input-wrap">
                        <i className="bi bi-phone ico"></i>
                        <input
                            type="tel"
                            placeholder="0912 345 678"
                            value={form.phone}
                            onChange={e => set("phone", e.target.value)}
                            className={fieldErrors.phone ? "error" : ""}
                        />
                    </div>
                    {fieldErrors.phone && <span className="field-err">{fieldErrors.phone}</span>}
                </div>

                {/* Gender */}
                <div className="field">
                    <label>GIỚI TÍNH</label>
                    <div className="input-wrap">
                        <i className="bi bi-gender-ambiguous ico"></i>
                        <select value={form.gender} onChange={e => set("gender", e.target.value)}>
                            <option value="">Chọn...</option>
                            <option value="male">Nam</option>
                            <option value="female">Nữ</option>
                            <option value="other">Khác</option>
                        </select>
                    </div>
                </div>

                {/* Password */}
                <div className="field span2">
                    <label>MẬT KHẨU <span className="req">*</span></label>
                    <div className="input-wrap">
                        <i className="bi bi-lock ico"></i>
                        <input
                            type={showPw ? "text" : "password"}
                            placeholder="Tối thiểu 8 ký tự"
                            value={form.password}
                            onChange={e => { set("password", e.target.value); checkPwStrength(e.target.value); }}
                            className={fieldErrors.password ? "error" : form.password ? "valid" : ""}
                        />
                        <button type="button" className="pw-toggle" onClick={() => setShowPw(p => !p)}>
                            <i className={showPw ? "bi bi-eye-slash" : "bi bi-eye"}></i>
                        </button>
                    </div>
                    {fieldErrors.password && <span className="field-err">{fieldErrors.password}</span>}
                    {form.password && (
                        <div className="pw-strength">
                            <div className="pw-bar">
                                {[1,2,3,4].map(i => (
                                    <div key={i} className="pw-seg"
                                        style={{ background: i <= pwStrength ? strengthColor[pwStrength] : undefined }} />
                                ))}
                            </div>
                            <span className="pw-label" style={{ color: strengthColor[pwStrength] }}>
                                {strengthLabel[pwStrength]}
                            </span>
                        </div>
                    )}
                </div>

                {/* Confirm */}
                <div className="field span2">
                    <label>XÁC NHẬN MẬT KHẨU <span className="req">*</span></label>
                    <div className="input-wrap">
                        <i className="bi bi-lock ico"></i>
                        <input
                            type="password"
                            placeholder="Nhập lại mật khẩu"
                            value={form.confirm}
                            onChange={e => set("confirm", e.target.value)}
                            className={
                                fieldErrors.confirm ? "error"
                                : form.confirm && form.confirm === form.password ? "valid"
                                : form.confirm ? "error" : ""
                            }
                        />
                        {form.confirm && form.confirm === form.password &&
                            <i className="bi bi-check-circle-fill check-icon"></i>}
                    </div>
                    {fieldErrors.confirm && <span className="field-err">{fieldErrors.confirm}</span>}
                </div>
            </div>

            <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? <span className="spinner" /> : "Tiếp tục →"}
            </button>
        </form>
    );
}

//bước3: Nhập OTP 
function StepOTP({ onSubmit, onResend, countdown, formatTime, loading, error, success }) {
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const refs = [useRef(), useRef(), useRef(), useRef(), useRef(), useRef()];

    const handleChange = (i, val) => {
        if (!/^\d?$/.test(val)) return;
        const next = [...otp];
        next[i] = val;
        setOtp(next);
        if (val && i < 5) refs[i + 1].current.focus();
        // tự submit khi đủ 6 số
        if (val && i === 5) {
            const code = [...next].join("");
            if (code.length === 6) onSubmit(code);
        }
    };

    const handleKeyDown = (i, e) => {
        if (e.key === "Backspace" && !otp[i] && i > 0)
            refs[i - 1].current.focus();
    };

    const handlePaste = (e) => {
        const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
        if (text.length === 6) {
            setOtp(text.split(""));
            onSubmit(text);
        }
        e.preventDefault();
    };

    return (
        <div className="step-content">
            <h2 className="form-title">Xác thực email</h2>
            <p className="form-sub">
                Mã OTP đã được gửi. Xem trong terminal của Express.<br />
                Có hiệu lực trong{" "}
                <span className={`countdown ${countdown === 0 ? "expired" : ""}`}>
                    {countdown > 0 ? formatTime(countdown) : "Hết hạn"}
                </span>
            </p>

            {error   && <div className="alert alert-error">⚠️ {error}</div>}
            {success && <div className="alert alert-success">✓ {success}</div>}
            <div className="otp-row" onPaste={handlePaste}>
                {otp.map((v, i) => (
                    <input
                        key={i}
                        ref={refs[i]}
                        className={`otp-box ${v ? "filled" : ""}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={v}
                        onChange={e => handleChange(i, e.target.value)}
                        onKeyDown={e => handleKeyDown(i, e)}
                        autoFocus={i === 0}
                    />
                ))}
            </div>

            <p className="otp-hint">
                Không nhận được mã?{" "}
                <button
                    type="button"
                    className={`resend-btn ${countdown > 0 ? "disabled" : ""}`}
                    onClick={onResend}
                    disabled={countdown > 0}
                >
                    {countdown > 0 ? `Gửi lại sau ${formatTime(countdown)}` : "Gửi lại"}
                </button>
            </p>

            <button
                className="btn-primary"
                type="button"
                disabled={loading || otp.join("").length < 6}
                onClick={() => onSubmit(otp.join(""))}
            >
                {loading ? <span className="spinner" /> : "Hoàn tất đăng ký 🎉"}
            </button>
        </div>
    );
}

//  Main Register Page 
export default function Register() {
    const navigate = useNavigate();
    const [savedForm, setSavedForm] = useState({ email: "", full_name: "" });
    const {
        step, role_id: role, setRole, loading, error, success,
        countdown, formatTime,
        goToInfo, submitInfo, submitOTP, resendOTP,
    } = useRegister();

    const handleOTPSubmit = async (otp) => {
        const ok = await submitOTP(otp);
        if (ok) setTimeout(() => navigate("/login"), 2500);
    };

    return (
        <div className="register-page">
            {/* Left panel */}
            <aside className="left-panel">
                <div className="brand">
                    <span className="brand-name">CST Shop</span>
                </div>
                <h1 className="hero-text">
                    Thời trang<br />không giới<br /><em>hạn.</em>
                </h1>
                <p className="hero-sub">
                    Tham gia cộng đồng hàng ngàn người yêu thời trang.
                    Mua, bán và cho thuê trang phục trên một nền tảng.
                </p>
                <ul className="feature-list">
                    {[
                        { icon: "bi-bag-heart", text: "Mua & Bán dễ dàng"        },
                        { icon: "bi-stars", text: "Cho thuê trang phục"       },
                        { icon: "bi-truck", text: "Giao hàng toàn quốc"       },
                        { icon: "bi-shield-check", text: "Thanh toán bảo mật"        },
                    ].map(f => (
                        <li key={f.text}>
                            <i className={`bi ${f.icon}`}></i> {f.text}
                        </li>
                    ))}
                </ul>
            </aside>

            {/* Right panel */}
            <main className="right-panel">
                <div className="form-wrapper">
                    <StepBar current={step} />

                    {step === 1 && (
                        <StepRole role={role} setRole={setRole} onNext={goToInfo} />
                    )}
                    {step === 2 && (
                        <StepInfo onSubmit={(data) => { setSavedForm({ email: data.email, full_name: data.full_name }); submitInfo(data); }} loading={loading} error={error} />
                    )}
                    {step === 3 && (
                        <StepOTP
                            onSubmit={handleOTPSubmit}
                            onResend={() => resendOTP(savedForm.email, savedForm.full_name)}
                            countdown={countdown}
                            formatTime={formatTime}
                            loading={loading}
                            error={error}
                            success={success}
                        />
                    )}
                </div>
            </main>
        </div>
    );
}