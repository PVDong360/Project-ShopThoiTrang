const jwt = require("jsonwebtoken");
require("dotenv").config();

const JWT_SECRET     = process.env.JWT_SECRET     || "cstshop_secret_key_2026";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

const jwtUtil = {
    // Tạo access token
    generate(payload) {
        return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    },

    // Xác thực token — trả về payload hoặc null
    verify(token) {
        try {
            return jwt.verify(token, JWT_SECRET);
        } catch {
            return null;
        }
    }
};

module.exports = jwtUtil;