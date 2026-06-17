import "./Footer.css";

export default function Footer() {
    return (
        <footer className="footer" id="contact">
            <div className="footer-inner">
                <div className="footer-brand">
                    <div>
                        <div className="brand-name">CST Shop</div>
                        <div className="footer-tagline">Thời trang không giới hạn</div>
                    </div>
                </div>
                <div className="footer-links">
                    <a href="#">Về chúng tôi</a>
                    <a href="#">Chính sách</a>
                    <a href="#">Hỗ trợ</a>
                    <a href="#">Liên hệ</a>
                </div>
                <div className="footer-copy">© 2026 CST Shop</div>
            </div>
        </footer>
    );
}
