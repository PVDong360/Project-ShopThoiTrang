const sequelize      = require("../config/db");
const Order          = require("../models/Order");
const OrderItem      = require("../models/OrderItem");
const Product        = require("../models/Product");
const ProductVariant = require("../models/ProductVariant");

// POST /api/orders/buy-now

const buyNow = async (req, res) => {
    const buyerId = req.user.user_id;
    const { product_id, variant_id, quantity = 1, address_receive } = req.body;

    //  Validate input 
    if (!product_id) {
        return res.status(400).json({ success: false, message: "Thiếu product_id." });
    }
    if (!address_receive || !address_receive.trim()) {
        return res.status(400).json({ success: false, message: "Vui lòng cung cấp địa chỉ nhận hàng." });
    }
    if (quantity < 1 || quantity > 100) {
        return res.status(400).json({ success: false, message: "Số lượng không hợp lệ." });
    }

    const t = await sequelize.transaction();
    try {
        //  Kiểm tra sản phẩm 
        const product = await Product.findOne({
            where: { product_id, is_active: true },
            transaction: t,
        });
        if (!product) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Sản phẩm không tồn tại hoặc đã ngừng bán." });
        }

        let unitPrice = parseFloat(product.base_price);
        let variantRow = null;

        //  Kiểm tra variant nếu có 
        if (variant_id) {
            variantRow = await ProductVariant.findOne({
                where: { variant_id, product_id },
                transaction: t,
                lock: t.LOCK.UPDATE, 
            });
            if (!variantRow) {
                await t.rollback();
                return res.status(404).json({ success: false, message: "Biến thể sản phẩm không tồn tại." });
            }
            if (variantRow.stock_quantity < quantity) {
                await t.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Không đủ hàng. Tồn kho hiện tại: ${variantRow.stock_quantity}.`,
                });
            }
            if (variantRow.price) unitPrice = parseFloat(variantRow.price);
        } else {
            // Nếu không chọn variant, kiểm tra tổng stock của product
            const [result] = await sequelize.query(
                `SELECT SUM(stock_quantity) AS total FROM product_variants WHERE product_id = :pid FOR UPDATE`,
                { replacements: { pid: product_id }, transaction: t }
            );
            const totalStock = parseInt(result[0]?.total ?? 0);
            if (totalStock < quantity) {
                await t.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Không đủ hàng. Tồn kho hiện tại: ${totalStock}.`,
                });
            }
        }

        const itemTotal   = Math.round(unitPrice * quantity);
        const orderTotal  = itemTotal;

        //  Tạo đơn hàng 
        const order = await Order.create({
            buyer_id: buyerId,
            order_type: "buy",
            total_price: orderTotal,
            address_receive: address_receive.trim(),
        }, { transaction: t });

        //  Tạo order item 
        await OrderItem.create({
            order_id:   order.order_id,
            seller_id:  product.seller_id,
            product_id: product.product_id,
            variant_id: variant_id || null,
            item_type:  "buy",
            quantity,
            total_price: itemTotal,
        }, { transaction: t });

        //  Giảm stock 
        if (variantRow) {
            await ProductVariant.update(
                { stock_quantity: variantRow.stock_quantity - quantity },
                { where: { variant_id }, transaction: t }
            );
        } else {
            // Giảm từ variant có stock nhiều nhất
            const variants = await ProductVariant.findAll({
                where: { product_id },
                order: [["stock_quantity", "DESC"]],
                transaction: t,
                lock: t.LOCK.UPDATE,
            });
            let remaining = quantity;
            for (const v of variants) {
                if (remaining <= 0) break;
                const deduct = Math.min(v.stock_quantity, remaining);
                await ProductVariant.update(
                    { stock_quantity: v.stock_quantity - deduct },
                    { where: { variant_id: v.variant_id }, transaction: t }
                );
                remaining -= deduct;
            }
        }

        await t.commit();
        return res.status(201).json({
            success: true,
            message: "Đặt hàng thành công!",
            data: {
                order_id:    order.order_id,
                order_type:  "buy",
                total_price: orderTotal,
                quantity,
            },
        });
    } catch (err) {
        await t.rollback();
        console.error("[buyNow] error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server khi đặt hàng." });
    }
};

// POST /api/orders/rent

const rentItem = async (req, res) => {
    const buyerId = req.user.user_id;
    const {
        product_id,
        variant_id,
        quantity = 1,
        rent_start_date,
        rent_end_date,
        address_receive,
    } = req.body;

    //  Validate input 
    if (!product_id) {
        return res.status(400).json({ success: false, message: "Thiếu product_id." });
    }
    if (!rent_start_date || !rent_end_date) {
        return res.status(400).json({ success: false, message: "Vui lòng cung cấp ngày thuê và ngày trả." });
    }
    if (!address_receive || !address_receive.trim()) {
        return res.status(400).json({ success: false, message: "Vui lòng cung cấp địa chỉ nhận hàng." });
    }

    const start = new Date(rent_start_date);
    const end   = new Date(rent_end_date);
    if (isNaN(start) || isNaN(end)) {
        return res.status(400).json({ success: false, message: "Ngày thuê không hợp lệ." });
    }
    if (end <= start) {
        return res.status(400).json({ success: false, message: "Ngày trả phải sau ngày thuê." });
    }

    // Tính số ngày thuê
    const diffDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));

    const t = await sequelize.transaction();
    try {
        //  Kiểm tra sản phẩm 
        const product = await Product.findOne({
            where: { product_id, is_active: true, is_rentable: true },
            transaction: t,
        });
        if (!product) {
            await t.rollback();
            return res.status(404).json({ success: false, message: "Sản phẩm không tồn tại hoặc không cho thuê." });
        }

        const rentPricePerDay = parseFloat(product.rent_price || product.base_price * 0.1);
        let variantRow = null;

        //  Kiểm tra variant nếu có 
        if (variant_id) {
            variantRow = await ProductVariant.findOne({
                where: { variant_id, product_id },
                transaction: t,
                lock: t.LOCK.UPDATE,
            });
            if (!variantRow) {
                await t.rollback();
                return res.status(404).json({ success: false, message: "Biến thể sản phẩm không tồn tại." });
            }
            if (variantRow.stock_quantity < quantity) {
                await t.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Không đủ hàng để thuê. Tồn kho: ${variantRow.stock_quantity}.`,
                });
            }
        } else {
            const [result] = await sequelize.query(
                `SELECT SUM(stock_quantity) AS total FROM product_variants WHERE product_id = :pid FOR UPDATE`,
                { replacements: { pid: product_id }, transaction: t }
            );
            const totalStock = parseInt(result[0]?.total ?? 0);
            if (totalStock < quantity) {
                await t.rollback();
                return res.status(400).json({
                    success: false,
                    message: `Không đủ hàng để thuê. Tồn kho: ${totalStock}.`,
                });
            }
        }

        // Tổng tiền thuê
        const itemTotal  = Math.round(rentPricePerDay * diffDays * quantity);
        const orderTotal = itemTotal;

        //  Tạo đơn hàng 
        const order = await Order.create({
            buyer_id: buyerId,
            order_type: "rent",
            total_price: orderTotal,
            address_receive: address_receive.trim(),
        }, { transaction: t });

        //  Tạo order item 
        await OrderItem.create({
            order_id:        order.order_id,
            seller_id:       product.seller_id,
            product_id:      product.product_id,
            variant_id:      variant_id || null,
            item_type:       "rent",
            quantity,
            total_price:     itemTotal,
            rent_start_date: rent_start_date,
            rent_end_date:   rent_end_date,
        }, { transaction: t });

        //  Giảm stock 
        if (variantRow) {
            await ProductVariant.update(
                { stock_quantity: variantRow.stock_quantity - quantity },
                { where: { variant_id }, transaction: t }
            );
        } else {
            const variants = await ProductVariant.findAll({
                where: { product_id },
                order: [["stock_quantity", "DESC"]],
                transaction: t,
                lock: t.LOCK.UPDATE,
            });
            let remaining = quantity;
            for (const v of variants) {
                if (remaining <= 0) break;
                const deduct = Math.min(v.stock_quantity, remaining);
                await ProductVariant.update(
                    { stock_quantity: v.stock_quantity - deduct },
                    { where: { variant_id: v.variant_id }, transaction: t }
                );
                remaining -= deduct;
            }
        }

        await t.commit();
        return res.status(201).json({
            success: true,
            message: "Đặt thuê thành công!",
            data: {
                order_id:        order.order_id,
                order_type:      "rent",
                total_price:     orderTotal,
                quantity,
                rent_days:       diffDays,
                rent_start_date,
                rent_end_date,
            },
        });
    } catch (err) {
        await t.rollback();
        console.error("[rentItem] error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server khi đặt thuê." });
    }
};

// GET /api/orders/my

const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.findAll({
            where: { buyer_id: req.user.user_id },
            include: [
                {
                    model: OrderItem,
                    as: "items",
                    include: [
                        { model: Product,        as: "product", attributes: ["product_id", "product_name", "image_url"] },
                        { model: ProductVariant, as: "variant", attributes: ["variant_id", "size", "color"] },
                    ],
                },
            ],
            order: [["created_at", "DESC"]],
        });

        return res.json({ success: true, data: orders });
    } catch (err) {
        console.error("[getMyOrders] error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
    try {
        const order = await Order.findOne({
            where: { order_id: req.params.id, buyer_id: req.user.user_id },
            include: [
                {
                    model: OrderItem,
                    as: "items",
                    include: [
                        { model: Product,        as: "product" },
                        { model: ProductVariant, as: "variant" },
                    ],
                },
            ],
        });

        if (!order) {
            return res.status(404).json({ success: false, message: "Đơn hàng không tồn tại." });
        }

        return res.json({ success: true, data: order });
    } catch (err) {
        console.error("[getOrderById] error:", err);
        return res.status(500).json({ success: false, message: "Lỗi server." });
    }
};

module.exports = { buyNow, rentItem, getMyOrders, getOrderById };