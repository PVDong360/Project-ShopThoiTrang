import { useState }   from "react";
import { Link }       from "react-router-dom";
import { useLogin }   from "../hooks/useLogin";
import GoogleButton   from "../components/GoogleButton";
import FacebookButton from "../components/FacebookButton";
import "./Login.css";

export default function Login() {
    const { login, loading, error } = useLogin();

    const [form,     setForm]     = useState({ email: "", password: "" });
    const [showPw,   setShowPw]   = useState(false);
    const [remember, setRemember] = useState(false);

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    const handleSubmit = (e) => {
        e.preventDefault();
        login(form);
    };

    return (
        <div className="login-page">
            {/*  Left panel  */}
            <aside className="login-left">
                <div className="blob blob-1" />
                <div className="blob blob-2" />
                <div className="blob blob-3" />

                <div className="left-content">
                    <div className="brand">
                        <span className="brand-name">CST Shop</span>
                    </div>
                    <h1 className="welcome-text">Chào mừng<br />trở lại!</h1>
                    <p className="welcome-sub">
                        Đăng nhập để tiếp tục khám phá thời trang,
                        quản lý đơn hàng và trang phục cho thuê của bạn.
                    </p>
                    <div className="stats-row">
                        {[
                            { num: "10K+", label: "Thành viên" },
                            { num: "50K+", label: "Sản phẩm"   },
                            { num: "4.9★", label: "Đánh giá"   },
                        ].map(s => (
                            <div className="stat-item" key={s.label}>
                                <div className="stat-num">{s.num}</div>
                                <div className="stat-label">{s.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </aside>

            {/*  Right panel  */}
            <main className="login-right">
                <div className="login-form-wrap">
                    <div className="form-header">
                        <h2 className="form-title">Đăng nhập</h2>
                        <p className="form-sub">Nhập thông tin tài khoản của bạn</p>
                    </div>

                    {/*  Social OAuth  */}
                    <div className="social-row">
                        <GoogleButton   label="Google"   />
                        <FacebookButton label="Facebook" />
                    </div>

                    <div className="divider"><span>hoặc đăng nhập bằng email</span></div>

                    {error && <div className="alert alert-error" role="alert">⚠️ {error}</div>}

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="field">
                            <label htmlFor="email">EMAIL</label>
                            <div className="input-wrap">
                                <i className="bi bi-envelope ico"></i>
                                <input
                                    id="email" type="email" placeholder="ban@email.com"
                                    value={form.email}
                                    onChange={e => set("email", e.target.value)}
                                    autoComplete="email"
                                    className={form.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? "valid" : ""}
                                />
                                {form.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) &&
                                    <i className="bi bi-check-circle-fill check-ico"></i>}
                            </div>
                        </div>

                        <div className="field">
                            <div className="input-wrap">
                                <i className="bi bi-lock ico"></i>
                                <input
                                    id="password"
                                    type={showPw ? "text" : "password"}
                                    placeholder="Nhập mật khẩu"
                                    value={form.password}
                                    onChange={e => set("password", e.target.value)}
                                    autoComplete="current-password"
                                />
                                <button type="button" className="pw-toggle"
                                    onClick={() => setShowPw(p => !p)}
                                    aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                                    <i className={showPw ? "bi bi-eye-slash" : "bi bi-eye"}></i>
                                </button>
                            </div>
                        </div>

                        <div className="remember-row">
                            <label className="remember-label" onClick={() => setRemember(p => !p)}>
                                <div className={`checkbox ${remember ? "checked" : ""}`}>
                                    {remember && <span>✓</span>}
                                </div>
                                Ghi nhớ đăng nhập
                            </label>
                        </div>

                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading ? <><span className="spinner" /> Đang đăng nhập...</> : "Đăng nhập →"}
                        </button>
                    </form>

                    <p className="register-hint">
                        Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
                    </p>
                </div>
            </main>
        </div>
    );
}
