const bcrypt          = require("bcryptjs");
const crypto          = require("crypto");
const axios           = require("axios");
const { Op }          = require("sequelize");
const { OAuth2Client } = require("google-auth-library");
const cloudinary      = require("../config/Cloudinary");
const User            = require("../models/User");
const OTP             = require("../models/Otp");
const SellerProfile   = require("../models/SellerProfile");
const jwtUtil         = require("../utils/jwt");

const ROLE_MAP = { customer: 1, seller: 2};

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

//  Helper: format user response
const formatUser = (user) => ({
    userId:       user.user_id,
    fullName:     user.full_name,
    email:        user.email,
    phone:        user.phone,
    avatarUrl:    user.avatar_url,
    gender:       user.gender,       
    dateOfBirth:  user.date_of_birth,
    role_id:      user.role_id,
    isVerified:   user.is_verified,
    authProvider: user.auth_provider
});

//  POST /api/auth/google

exports.googleAuth = async (req, res) => {
    try {
        const { credential } = req.body;
        if (!credential) {
            return res.status(400).json({ success: false, message: "Thiếu Google credential." });
        }

        // 1. Verify token với Google
        let ticket;
        try {
            ticket = await googleClient.verifyIdToken({
                idToken:  credential,
                audience: process.env.GOOGLE_CLIENT_ID
            });
        } catch {
            return res.status(401).json({ success: false, message: "Google token không hợp lệ hoặc đã hết hạn." });
        }

        const payload = ticket.getPayload();
        const { sub: googleId, email, name, picture } = payload;

        if (!email) {
            return res.status(400).json({ success: false, message: "Tài khoản Google không có email." });
        }

        // 2a. Tìm theo google_id trước
        let user = await User.findOne({ where: { google_id: googleId } });

        // 2b. Tìm theo email
        if (!user) {
            user = await User.findOne({ where: { email } });
        }

        if (user) {
            // Tài khoản bị khoá
            if (!user.is_active) {
                return res.status(403).json({ success: false, message: "Tài khoản đã bị khóa. Vui lòng liên hệ hỗ trợ." });
            }

            // Nếu trước đây đăng ký local → liên kết google_id
            if (!user.google_id) {
                await user.update({
                    google_id:     googleId,
                    auth_provider: "google",
                    avatar_url:    user.avatar_url || picture || null,
                    is_verified:   true
                });
            }
        } else {
            // 2c. Tạo user mới bằng Google — không cần OTP, Google đã xác thực
            user = await User.create({
                email,
                full_name:     name || email.split("@")[0],
                avatar_url:    picture || null,
                google_id:     googleId,
                auth_provider: "google",
                password_hash: null,   
                role_id:       1,    
                is_verified:   true,   
                is_active:     true
            });
        }

        // 3. Tạo JWT
        const token = jwtUtil.generate({ userId: user.user_id, role_id: user.role_id });

        return res.status(200).json({
            success: true,
            message: "Đăng nhập Google thành công!",
            data: { token, user: formatUser(user) }
        });

    } catch (err) {
        console.error("Google auth error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server. Vui lòng thử lại." });
    }
};

//  POST /api/auth/google-token

exports.googleTokenAuth = async (req, res) => {
    try {
        const { sub: googleId, email, name, picture } = req.body;

        if (!googleId) {
            return res.status(400).json({ success: false, message: "Thiếu thông tin Google." });
        }

        let user = await User.findOne({ where: { google_id: googleId } });
        if (!user && email) user = await User.findOne({ where: { email } });

        if (user) {
            if (!user.is_active)
                return res.status(403).json({ success: false, message: "Tài khoản đã bị khóa." });
            if (!user.google_id) {
                await user.update({ google_id: googleId, auth_provider: "google",
                    avatar_url: user.avatar_url || picture || null, is_verified: true });
            }
        } else {
            user = await User.create({
                email, full_name: name || email?.split("@")[0] || "Google User",
                avatar_url: picture || null, google_id: googleId,
                auth_provider: "google", password_hash: null,
                role_id: 1, is_verified: true, is_active: true
            });
        }

        const token = jwtUtil.generate({ userId: user.user_id, role_id: user.role_id });
        return res.status(200).json({
            success: true, message: "Đăng nhập Google thành công!",
            data: { token, user: formatUser(user) }
        });
    } catch (err) {
        console.error("Google token auth error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};


//  Body: { accessToken }  ← access token Facebook JS SDK trả về

exports.facebookAuth = async (req, res) => {
    try {
        const { accessToken } = req.body;
        if (!accessToken) {
            return res.status(400).json({ success: false, message: "Thiếu Facebook access token." });
        }

        // 1. Verify token bằng Facebook Graph API
        let fbData;
        try {
            const fbRes = await axios.get("https://graph.facebook.com/me", {
                params: {
                    access_token: accessToken,
                    fields:       "id,name,email,picture.type(large)"
                }
            });
            fbData = fbRes.data;
        } catch {
            return res.status(401).json({ success: false, message: "Facebook token không hợp lệ hoặc đã hết hạn." });
        }

        const { id: facebookId, name, email, picture } = fbData;
        const avatarUrl = picture?.data?.url || null;

        // 2a. Tìm theo facebook_id trước
        let user = await User.findOne({ where: { facebook_id: facebookId } });

        // 2b. Tìm theo email
        if (!user && email) {
            user = await User.findOne({ where: { email } });
        }

        if (user) {
            if (!user.is_active) {
                return res.status(403).json({ success: false, message: "Tài khoản đã bị khóa. Vui lòng liên hệ hỗ trợ." });
            }
            // Liên kết facebook_id nếu chưa có
            if (!user.facebook_id) {
                await user.update({
                    facebook_id:   facebookId,
                    auth_provider: "facebook",
                    avatar_url:    user.avatar_url || avatarUrl,
                    is_verified:   true
                });
            }
        } else {
            // 2c. Tạo user mới — Facebook đã xác thực, không cần OTP
            user = await User.create({
                email:         email || null,          
                full_name:     name || "Facebook User",
                avatar_url:    avatarUrl,
                facebook_id:   facebookId,
                auth_provider: "facebook",
                password_hash: null,
                role_id:       1,                    
                is_verified:   true,
                is_active:     true
            });
        }

        // 3. Tạo JWT
        const token = jwtUtil.generate({ userId: user.user_id, role_id: user.role_id });

        return res.status(200).json({
            success: true,
            message: "Đăng nhập Facebook thành công!",
            data: { token, user: formatUser(user) }
        });

    } catch (err) {
        console.error("Facebook auth error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server. Vui lòng thử lại." });
    }
};


exports.register = async (req, res) => {
    try {
        const { full_name, email, phone, password, gender, role_id, otp_code } = req.body;

        if (!full_name || !email || !password)
            return res.status(400).json({ success: false, message: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu." });

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email))
            return res.status(400).json({ success: false, message: "Email không hợp lệ." });

        if (password.length < 8)
            return res.status(400).json({ success: false, message: "Mật khẩu tối thiểu 8 ký tự." });

        const whereClause = phone ? { [Op.or]: [{ email }, { phone }] } : { email };
        const existing = await User.findOne({ where: whereClause });
        if (existing) {
            const field = existing.email === email ? "Email" : "Số điện thoại";
            return res.status(409).json({ success: false, message: `${field} đã được sử dụng.` });
        }

        const password_hash = await bcrypt.hash(password, 10);
        const userRoleId = ROLE_MAP[role_id] || 1;

        const user = await User.create({
            full_name, email,
            phone:         phone || null,
            password_hash,
            gender:        gender || null,
            role_id:       userRoleId,
            is_verified:   false,
            auth_provider: "local"
        });

        // Nhận otp_code từ emailJS, lưu vào DB
        if (!otp_code)
            return res.status(400).json({ success: false, message: "Thiếu mã OTP." });
        const expiredAt = new Date(Date.now() + 2 * 60 * 1000);
        await OTP.destroy({ where: { user_id: user.user_id, purpose: "register", is_used: false } });
        await OTP.create({ user_id: user.user_id, otp_code: otp_code.toString(), purpose: "register", expired_at: expiredAt });

        return res.status(201).json({
            success: true,
            message: `Mã OTP đã được gửi tới ${email}.`,
            data: { userId: user.user_id, email: user.email, fullName: user.full_name }
        });

    } catch (err) {
        console.error("Register error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};

//  POST /api/auth/verify-otp
exports.verifyOTP = async (req, res) => {
    try {
        const { userId, otp } = req.body;
        if (!userId || !otp)
            return res.status(400).json({ success: false, message: "Thiếu userId hoặc mã OTP." });

        const record = await OTP.findOne({
            where: {
                user_id: userId, otp_code: otp.toString(),
                purpose: "register", is_used: false,
                expired_at: { [Op.gt]: new Date() }
            }
        });

        if (!record)
            return res.status(400).json({ success: false, message: "Mã OTP không đúng hoặc đã hết hạn." });

        await record.update({ is_used: true });
        await User.update({ is_verified: true }, { where: { user_id: userId } });

        return res.status(200).json({ success: true, message: "Xác thực email thành công!" });
    } catch (err) {
        console.error("VerifyOTP error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};


//  POST /api/auth/resend-otp
exports.resendOTP = async (req, res) => {
    try {
        const { userId, otp_code } = req.body;
        if (!userId)
            return res.status(400).json({ success: false, message: "Thiếu userId." });

        const user = await User.findByPk(userId);
        if (!user)        return res.status(404).json({ success: false, message: "Không tìm thấy tài khoản." });
        if (user.is_verified) return res.status(400).json({ success: false, message: "Tài khoản đã xác thực rồi." });

        // Nhận otp_code mới từ EmailJS, cập nhật DB
        if (!otp_code)
            return res.status(400).json({ success: false, message: "Thiếu mã OTP." });
        await OTP.destroy({ where: { user_id: userId, purpose: "register", is_used: false } });
        const expiredAt = new Date(Date.now() + 2 * 60 * 1000);
        await OTP.create({ user_id: userId, otp_code: otp_code.toString(), purpose: "register", expired_at: expiredAt });

        return res.status(200).json({ success: true, message: "Mã OTP mới đã được gửi." });
    } catch (err) {
        console.error("ResendOTP error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};

//  POST /api/auth/login
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password)
            return res.status(400).json({ success: false, message: "Vui lòng nhập email và mật khẩu." });

        const user = await User.findOne({ where: { email } });
        if (!user)
            return res.status(401).json({ success: false, message: "Email hoặc mật khẩu không đúng." });

        if (!user.is_active)
            return res.status(403).json({ success: false, message: "Tài khoản đã bị khóa." });

        // Tài khoản mạng xã hội không có mật khẩu
        if ((user.auth_provider === "google" || user.auth_provider === "facebook") && !user.password_hash) {
            const providerLabel = user.auth_provider === "facebook" ? "Facebook" : "Google";
            return res.status(400).json({
                success: false,
                message: `Tài khoản này đăng nhập bằng ${providerLabel}. Vui lòng dùng nút "Đăng nhập với ${providerLabel}".`
            });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch)
            return res.status(401).json({ success: false, message: "Email hoặc mật khẩu không đúng." });

        if (!user.is_verified)
            return res.status(403).json({
                success: false,
                message: "Tài khoản chưa xác thực email.",
                data: { userId: user.user_id, needVerify: true }
            });

        const token = jwtUtil.generate({ userId: user.user_id, role_id: user.role_id });

        return res.status(200).json({
            success: true,
            message: "Đăng nhập thành công!",
            data: { token, user: formatUser(user) }
        });
    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};

//  GET /api/auth/me
exports.getMe = async (req, res) => {
    return res.status(200).json({ success: true, data: formatUser(req.user) });
};

//  PUT /api/auth/me
exports.updateProfile = async (req, res) => {
    try {
        const { full_name, phone, gender, date_of_birth } = req.body;
        const user = req.user;

        if (full_name !== undefined) {
            if (!full_name.trim())
                return res.status(400).json({ success: false, message: "Họ tên không được để trống." });
            user.full_name = full_name.trim();
        }

        if (phone !== undefined && phone !== user.phone) {
            if (phone) {
                const existing = await User.findOne({
                    where: { phone, user_id: { [Op.ne]: user.user_id } }
                });
                if (existing)
                    return res.status(409).json({ success: false, message: "Số điện thoại đã được sử dụng." });
            }
            user.phone = phone || null;
        }

        if (gender !== undefined) user.gender = gender || null;
        if (date_of_birth !== undefined) user.date_of_birth = date_of_birth || null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Cập nhật hồ sơ thành công!",
            data: formatUser(user)
        });
    } catch (err) {
        console.error("UpdateProfile error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};

// Thay Avatar
exports.updateAvatar = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Vui lòng chọn ảnh." });
        }
 
        const user = req.user;
 
        // Xóa ảnh cũ trên Cloudinary
        if (user.avatar_url && user.avatar_url.includes("cloudinary")) {
            try {
                // Lấy public_id từ URL: .../shop_thoitrang/avatars/filename → shop_thoitrang/avatars/filename
                const parts    = user.avatar_url.split("/");
                const uploadIdx = parts.indexOf("upload");
                if (uploadIdx !== -1) {
                    // Bỏ version nếu có
                    let publicParts = parts.slice(uploadIdx + 1);
                    if (/^v\d+$/.test(publicParts[0])) publicParts = publicParts.slice(1);
                    const publicId = publicParts.join("/").replace(/\.[^/.]+$/, ""); // bỏ extension
                    await cloudinary.uploader.destroy(publicId);
                }
            } catch (e) {
                // Không critical nếu xóa ảnh cũ thất bại
                console.warn("[updateAvatar] Không xóa được ảnh cũ:", e.message);
            }
        }
 
        // req.file.path là Cloudinary URL do multer-storage-cloudinary trả về
        user.avatar_url = req.file.path;
        await user.save();
 
        return res.json({
            success: true,
            message: "Cập nhật avatar thành công!",
            data: formatUser(user),
        });
    } catch (err) {
        console.error("[updateAvatar] error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server khi cập nhật avatar." });
    }
};
 
//  PUT /api/auth/me/password  — Đổi mật khẩu
exports.changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;
        const user = req.user;
 
        if (!new_password || new_password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Mật khẩu mới phải có ít nhất 8 ký tự.",
            });
        }
 
        // Nếu tài khoản đã có password_hash thì phải xác minh mật khẩu cũ
        if (user.password_hash) {
            if (!current_password) {
                return res.status(400).json({
                    success: false,
                    message: "Vui lòng nhập mật khẩu hiện tại.",
                });
            }
            const isMatch = await bcrypt.compare(current_password, user.password_hash);
            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Mật khẩu hiện tại không đúng.",
                });
            }
        }
 
        user.password_hash = await bcrypt.hash(new_password, 10);
        await user.save();
 
        return res.json({ success: true, message: "Đổi mật khẩu thành công!" });
    } catch (err) {
        console.error("[changePassword] error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};
 

//  POST /api/auth/me/switch-to-seller
exports.switchToSeller = async (req, res) => {
    try {
        const user = req.user;

        if (user.role_id !== 1) {
            return res.status(400).json({
                success: false,
                message: "Chỉ Khách hàng mới có thể chuyển thành Người bán.",
            });
        }

        // Tạo seller_profile nếu chưa có
        const existing = await SellerProfile.findOne({ where: { user_id: user.user_id } });
        if (!existing) {
            await SellerProfile.create({
                user_id:          user.user_id,
                shop_name:        user.full_name + "'s Shop",
                shop_description: "",
                verify_status:    "approved",
            });
        }

        user.role_id = 2; // seller
        await user.save();

        // Lấy seller_id để trả về cho frontend
        const profile = existing || await SellerProfile.findOne({ where: { user_id: user.user_id } });

        return res.json({
            success: true,
            message: "Chuyển sang Người bán thành công!",
            data: {
                ...formatUser(user),
                seller_id: profile?.seller_id ?? null,
                shop_name: profile?.shop_name ?? null,
            },
        });
    } catch (err) {
        console.error("[switchToSeller] error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};

