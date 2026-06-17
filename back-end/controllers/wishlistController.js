const Wishlist = require("../models/Wishlist");
const Product  = require("../models/Product");
const Subcategory    = require("../models/Subcategory");
const ProductVariant = require("../models/ProductVariant");
const { Op } = require("sequelize");

// GET /api/wishlist
exports.getWishlist = async (req, res) => {
    try {
        const rows = await Wishlist.findAll({
            where: { user_id: req.user.user_id },
            include: [{
                model: Product, as: "product",
                where: { is_active: true },
                required: true,
                include: [
                    { model: Subcategory,    as: "subcategory" },
                    { model: ProductVariant, as: "variants"    },
                ],
            }],
            order: [["added_at", "DESC"]],
        });
        return res.json({ success: true, data: rows.map(r => r.product) });
    } catch (err) {
        console.error("getWishlist:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// POST /api/wishlist/:productId
exports.toggleWishlist = async (req, res) => {
    try {
        const { productId } = req.params;
        const existing = await Wishlist.findOne({
            where: { user_id: req.user.user_id, product_id: productId },
        });
        if (existing) {
            await existing.destroy();
            return res.json({ success: true, wished: false, message: "Đã bỏ yêu thích." });
        }
        await Wishlist.create({ user_id: req.user.user_id, product_id: productId });
        return res.json({ success: true, wished: true, message: "Đã thêm vào yêu thích." });
    } catch (err) {
        console.error("toggleWishlist:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// GET /api/wishlist/ids
exports.getWishlistIds = async (req, res) => {
    try {
        const rows = await Wishlist.findAll({
            where: { user_id: req.user.user_id },
            attributes: ["product_id"],
        });
        return res.json({ success: true, data: rows.map(r => r.product_id) });
    } catch (err) {
        console.error("getWishlistIds:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};