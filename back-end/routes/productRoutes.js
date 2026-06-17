const express    = require("express");
const router     = express.Router();
const ctrl       = require("../controllers/productController");
const upload     = require("../middleware/upload");
const cloudinary = require("../config/cloudinary");

//  Categories 
router.get("/categories",        ctrl.getAllCategories);
router.get("/categories/:id",    ctrl.getCategoryById);

//  Subcategories 
// GET /api/subcategories?category_id=1
router.get("/subcategories",     ctrl.getAllSubcategories);

//  Products 
router.get("/products",                    ctrl.getAllProducts);
router.get("/products/seller/:sellerId",   ctrl.getProductsBySeller);
router.get("/products/:id",               ctrl.getProductById);

//  Upload ảnh Cloudinary
router.post("/upload", upload.single("image"), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: "Không có file ảnh." });
    }

    return res.json({
        success:   true,
        url:       req.file.path,      
        public_id: req.file.filename,
        size:      req.file.size,
        message:   "Upload ảnh thành công!",
    });
});

//  Xoá ảnh khỏi Cloudinary 
router.delete("/upload", async (req, res) => {
    try {
        const { public_id } = req.body;
        if (!public_id) {
            return res.status(400).json({ success: false, message: "Thiếu public_id." });
        }

        const result = await cloudinary.uploader.destroy(public_id);

        if (result.result !== "ok" && result.result !== "not found") {
            return res.status(400).json({ success: false, message: "Không thể xoá ảnh.", result });
        }

        return res.json({ success: true, message: "Đã xoá ảnh.", result: result.result });
    } catch (err) {
        console.error("deleteImage:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
});

//  Error handler cho multer 
router.use((err, req, res, next) => {
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ success: false, message: "File ảnh quá lớn. Tối đa 5MB." });
    }
    if (err.message) {
        return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
});

module.exports = router;
//  Seller routes (yêu cầu đăng nhập + role seller) 
const { protect } = require("../middleware/Authmiddleware");

const sellerOnly = (req, res, next) => {
    if (req.user?.role_id !== 2) {
        return res.status(403).json({ success: false, message: "Chỉ Người bán mới có quyền thực hiện." });
    }
    next();
};

router.get   ("/seller/stats",        protect, sellerOnly, ctrl.getSellerStats);
router.get   ("/seller/products",     protect, sellerOnly, ctrl.getMyProducts);
router.post  ("/seller/products",     protect, sellerOnly, ctrl.createProduct);
router.delete("/seller/products/:id", protect, sellerOnly, ctrl.deleteMyProduct);
router.put   ("/seller/products/:id", protect, sellerOnly, ctrl.updateMyProduct);