const jwtUtil = require("../utils/jwt");
const User    = require("../models/User");

const protect = async (req, res, next) => {
    try {
        const header = req.headers.authorization;
        if (!header || !header.startsWith("Bearer ")) {
            return res.status(401).json({ success: false, message: "Chưa đăng nhập." });
        }

        const token   = header.split(" ")[1];
        const decoded = jwtUtil.verify(token);
        if (!decoded) {
            return res.status(401).json({ success: false, message: "Token không hợp lệ hoặc đã hết hạn." });
        }

        const user = await User.findByPk(decoded.userId);
        if (!user || !user.is_active) {
            return res.status(401).json({ success: false, message: "Tài khoản không tồn tại hoặc đã bị khóa." });
        }

        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: "Xác thực thất bại." });
    }
};

module.exports = { protect };