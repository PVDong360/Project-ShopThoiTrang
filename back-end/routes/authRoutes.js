const express  = require("express");
const router   = express.Router();
const ctrl     = require("../controllers/authController");
const { protect } = require("../middleware/Authmiddleware");
const upload   = require("../middleware/upload");

//  Auth OAuth & local 
router.post("/google",        ctrl.googleAuth);
router.post("/google-token",  ctrl.googleTokenAuth);
router.post("/facebook",      ctrl.facebookAuth);
router.post("/register",      ctrl.register);
router.post("/verify-otp",    ctrl.verifyOTP);
router.post("/resend-otp",    ctrl.resendOTP);
router.post("/login",         ctrl.login);

//  Profile
router.get  ("/me",                   protect, ctrl.getMe);
router.put  ("/me",                   protect, ctrl.updateProfile);

//  Avatar: PATCH /api/auth/me/avatar
router.patch("/me/avatar", protect, (req, _res, next) => { req.query.type = "avatars"; next(); }, upload.single("avatar"), ctrl.updateAvatar);

//  Đổi mật khẩu: PUT /api/auth/me/password 
router.put  ("/me/password", protect, ctrl.changePassword);

//  Chuyển vai trò 
router.post ("/me/switch-to-seller",   protect, ctrl.switchToSeller);

module.exports = router;