const { Op } = require("sequelize");
const Category = require("../models/Category");
const Subcategory = require("../models/Subcategory");
const Product = require("../models/Product");
const ProductVariant = require("../models/ProductVariant");

// GET /api/categories
exports.getAllCategories = async (req, res) => {
    try {
        const categories = await Category.findAll({
            include: [
                {
                    model: Subcategory,
                    as: "subcategories",
                    attributes: ["subcategory_id", "subcategory_name"],
                },
            ],
        });

        return res.json({ success: true, data: categories });
    } catch (err) {
        console.error("getAllCategories:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// GET /api/categories/:id
exports.getCategoryById = async (req, res) => {
    try {
        const category = await Category.findByPk(req.params.id, {
            include: [{ model: Subcategory, as: "subcategories" }],
        });

        if (!category) {
            return res.status(404).json({ success: false, message: "Danh mục không tồn tại." });
        }

        return res.json({ success: true, data: category });
    } catch (err) {
        console.error("getCategoryById:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// GET /api/subcategories
exports.getAllSubcategories = async (req, res) => {
    try {
        const subcategories = await Subcategory.findAll({
            include: [{ model: Category, as: "category", attributes: ["category_id", "category_name"] }],
        });

        return res.json({ success: true, data: subcategories });
    } catch (err) {
        console.error("getAllSubcategories:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

exports.getAllProducts = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            category_id,
            subcategory_id,
            is_rentable,
            min_price,
            max_price,
            search,
            sort = "newest",
        } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        //  WHERE cho products 
        const where = { is_active: true };

        if (subcategory_id) where.subcategory_id = parseInt(subcategory_id);
        if (is_rentable !== undefined) where.is_rentable = is_rentable === "true";
        if (min_price || max_price) {
            where.base_price = {};
            if (min_price) where.base_price[Op.gte] = parseFloat(min_price);
            if (max_price) where.base_price[Op.lte] = parseFloat(max_price);
        }
        if (search) where.product_name = { [Op.like]: `%${search}%` };

        //  WHERE cho subcategory
        const subcategoryWhere = {};
        if (category_id) subcategoryWhere.category_id = parseInt(category_id);

        //  ORDER 
        let order;
        switch (sort) {
            case "price_asc":  order = [["base_price", "ASC"]];  break;
            case "price_desc": order = [["base_price", "DESC"]]; break;
            default:           order = [["created_at", "DESC"]]; // newest
        }

        const { count, rows } = await Product.findAndCountAll({
    where,
    include: [
        {
            model: Subcategory,
            as: "subcategory",
            attributes: [
                "subcategory_id",
                "subcategory_name",
                "category_id"
            ],
            where: Object.keys(subcategoryWhere).length
                ? subcategoryWhere
                : undefined,
            include: [
                {
                    model: Category,
                    as: "category",
                    attributes: [
                        "category_id",
                        "category_name"
                    ]
                }
            ]
        },
        {
            model: ProductVariant,
            as: "variants",
            separate: true,
        }
    ],

    order,
    limit: parseInt(limit),
    offset,
    distinct: true
});

        return res.json({
            success: true,
            data: rows,
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit)),
            },
        });
    } catch (err) {
    console.error("getAllProducts:", err);

    return res.status(500).json({
        success: false,
        error: err.message,
        stack: err.stack
    });
}
};

//GET /api/products/:id
exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findOne({
            where: { product_id: req.params.id, is_active: true },
            include: [
                    {
                        model: Subcategory,
                        as: "subcategory",
                        attributes: [
                            "subcategory_id",
                            "subcategory_name",
                            "category_id"
                        ]
                    }
                ],
        });

        if (!product) {
            return res.status(404).json({ success: false, message: "Sản phẩm không tồn tại." });
        }

        return res.json({ success: true, data: product });
    } catch (err) {
        console.error("getProductById:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// GET /api/products/seller/:sellerId
exports.getProductsBySeller = async (req, res) => {
    try {
        const { page = 1, limit = 12 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count, rows } = await Product.findAndCountAll({
            where: { seller_id: req.params.sellerId, is_active: true },
            include: [
                { model: Subcategory, as: "subcategory" },
                { model: ProductVariant, as: "variants" },
            ],
            order: [["created_at", "DESC"]],
            limit: parseInt(limit),
            offset,
            distinct: true,
        });

        return res.json({
            success: true,
            data: rows,
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit)),
            },
        });
    } catch (err) {
        console.error("getProductsBySeller:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};



//  SELLER — Quản lý sản phẩm của mình


// POST /api/seller/products
exports.createProduct = async (req, res) => {
    try {
        const {
            product_name, description, image_url, base_price,
            rent_price, is_rentable, subcategory_id, variants = []
        } = req.body;

        if (!product_name || !image_url || !base_price) {
            return res.status(400).json({
                success: false,
                message: "Vui lòng nhập tên sản phẩm, ảnh và giá bán."
            });
        }

        // Lấy seller_id từ user đang đăng nhập
        const SellerProfile = require("../models/SellerProfile");
        const profile = await SellerProfile.findOne({ where: { user_id: req.user.user_id } });
        if (!profile) {
            return res.status(403).json({
                success: false,
                message: "Bạn chưa có hồ sơ người bán. Vui lòng chuyển sang vai trò Người bán trước."
            });
        }

        const product = await Product.create({
            product_name,
            description: description || null,
            image_url,
            base_price,
            rent_price: is_rentable ? (rent_price || null) : null,
            is_rentable: !!is_rentable,
            subcategory_id: subcategory_id || null,
            seller_id: profile.seller_id,
            is_active: true,
        });

        // Tạo variants nếu có
        if (variants.length > 0) {
            const variantData = variants.map(v => ({
                product_id:     product.product_id,
                size:           v.size || null,
                color:          v.color || null,
                material:       v.material || null,
                price:          v.price || base_price,
                stock_quantity: v.stock_quantity || 0,
            }));
            await ProductVariant.bulkCreate(variantData);
        }

        const created = await Product.findByPk(product.product_id, {
            include: [
                { model: Subcategory, as: "subcategory" },
                { model: ProductVariant, as: "variants" },
            ],
        });

        return res.status(201).json({
            success: true,
            message: "Đăng sản phẩm thành công!",
            data: created,
        });
    } catch (err) {
        console.error("createProduct:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// GET /api/seller/products
exports.getMyProducts = async (req, res) => {
    try {
        const { page = 1, limit = 12 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const SellerProfile = require("../models/SellerProfile");
        const profile = await SellerProfile.findOne({ where: { user_id: req.user.user_id } });
        if (!profile) {
            return res.json({ success: true, data: [], pagination: { total: 0, page: 1, limit: 12, totalPages: 0 } });
        }

        const { count, rows } = await Product.findAndCountAll({
            where: { seller_id: profile.seller_id },
            include: [
                { model: Subcategory, as: "subcategory", attributes: ["subcategory_id", "subcategory_name"] },
                { model: ProductVariant, as: "variants" },
            ],
            order: [["created_at", "DESC"]],
            limit: parseInt(limit),
            offset,
            distinct: true,
        });

        return res.json({
            success: true,
            data: rows,
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / parseInt(limit)),
            },
        });
    } catch (err) {
        console.error("getMyProducts:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// DELETE /api/seller/products/:id
exports.deleteMyProduct = async (req, res) => {
    try {
        const SellerProfile = require("../models/SellerProfile");
        const profile = await SellerProfile.findOne({ where: { user_id: req.user.user_id } });
        if (!profile) return res.status(403).json({ success: false, message: "Không có quyền." });

        const product = await Product.findOne({
            where: { product_id: req.params.id, seller_id: profile.seller_id }
        });
        if (!product) return res.status(404).json({ success: false, message: "Sản phẩm không tồn tại." });

        await product.update({ is_active: false });
        return res.json({ success: true, message: "Đã xóa sản phẩm." });
    } catch (err) {
        console.error("deleteMyProduct:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};

// PUT /api/seller/products/:id

exports.updateMyProduct = async (req, res) => {
    try {
        const SellerProfile   = require("../models/SellerProfile");
        const ProductVariant  = require("../models/ProductVariant");

        const profile = await SellerProfile.findOne({ where: { user_id: req.user.user_id } });
        if (!profile) return res.status(403).json({ success: false, message: "Không có quyền." });

        const product = await Product.findOne({
            where: { product_id: req.params.id, seller_id: profile.seller_id }
        });
        if (!product) return res.status(404).json({ success: false, message: "Sản phẩm không tồn tại." });

        const {
            product_name, description, image_url, base_price,
            rent_price, is_rentable, subcategory_id, variants = []
        } = req.body;

        await product.update({
            product_name:   product_name   ?? product.product_name,
            description:    description    ?? product.description,
            image_url:      image_url      ?? product.image_url,
            base_price:     base_price     ?? product.base_price,
            rent_price:     is_rentable ? (rent_price || null) : null,
            is_rentable:    is_rentable !== undefined ? !!is_rentable : product.is_rentable,
            subcategory_id: subcategory_id || null,
        });

        // Cập nhật variants: xóa cũ, tạo lại mới
        if (variants.length > 0) {
            await ProductVariant.destroy({ where: { product_id: product.product_id } });
            const variantData = variants.map(v => ({
                product_id:     product.product_id,
                size:           v.size     || null,
                color:          v.color    || null,
                material:       v.material || null,
                price:          v.price    || base_price || product.base_price,
                stock_quantity: Number(v.stock_quantity) || 0,
            }));
            await ProductVariant.bulkCreate(variantData);
        }

        const updated = await Product.findByPk(product.product_id, {
            include: [
                { model: Subcategory,    as: "subcategory" },
                { model: ProductVariant, as: "variants"    },
            ],
        });

        return res.json({ success: true, message: "Cập nhật thành công!", data: updated });
    } catch (err) {
        console.error("updateMyProduct:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};


 //seller dashboard stats
exports.getSellerStats = async (req, res) => {
    try {
        const SellerProfile = require("../models/SellerProfile");
        const { Op: SeqOp } = require("sequelize");
        const Order     = require("../models/Order");
        const OrderItem = require("../models/OrderItem");

        const profile = await SellerProfile.findOne({ where: { user_id: req.user.user_id } });
        if (!profile) {
            return res.json({ success: true, data: { totalProducts: 0, totalOrders: 0, totalRevenue: 0, recentProducts: [] } });
        }

        const totalProducts = await Product.count({ where: { seller_id: profile.seller_id, is_active: true } });

        const recentProducts = await Product.findAll({
            where: { seller_id: profile.seller_id, is_active: true },
            order: [["created_at", "DESC"]],
            limit: 5,
            include: [{ model: Subcategory, as: "subcategory", attributes: ["subcategory_name"] }],
        });

        // Tổng đơn hàng và doanh thu
        const orderItems = await OrderItem.findAll({ where: { seller_id: profile.seller_id } });
        const totalOrders  = orderItems.length;
        const totalRevenue = orderItems.reduce((sum, i) => sum + Number(i.total_price), 0);

        return res.json({
            success: true,
            data: { totalProducts, totalOrders, totalRevenue, recentProducts, sellerId: profile.seller_id, shopName: profile.shop_name },
        });
    } catch (err) {
        console.error("getSellerStats:", err);
        return res.status(500).json({ success: false, message: "Lỗi máy chủ." });
    }
};