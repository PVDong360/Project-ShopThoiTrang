const multer = require("multer");
const path   = require("path");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
    cloudinary,
    params: (req, file) => {
        const type    = req.query.type || req.body.type || "products";
        const allowed = ["products", "materials", "avatars"];
        const folder  = allowed.includes(type) ? type : "products";

        const ext      = path.extname(file.originalname).toLowerCase();
        const basename = path
            .basename(file.originalname, ext)
            .toLowerCase()
            .replace(/\s+/g, "-")
            .replace(/[^a-z0-9\-_.]/g, "");

        return {
            folder: `shop_thoitrang/${folder}`,
            public_id: `${basename}-${Date.now()}`,
            resource_type: "image",
        };
    },
});

const fileFilter = (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif|avif/;
    const extOk   = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimeOk  = allowed.test(file.mimetype);
    if (extOk && mimeOk) {
        cb(null, true);
    } else {
        cb(new Error("Chỉ chấp nhận file ảnh: jpeg, jpg, png, webp, gif, avif"));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

module.exports = upload;