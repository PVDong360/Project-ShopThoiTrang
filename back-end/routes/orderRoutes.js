const express = require("express");
const router  = express.Router();
const { protect } = require("../middleware/Authmiddleware");
const {
    buyNow,
    rentItem,
    getMyOrders,
    getOrderById,
} = require("../controllers/orderController");

// Tất cả route order đều yêu cầu đăng nhập
router.use(protect);

// POST /api/orders/buy-now  
router.post("/buy-now", buyNow);

// POST /api/orders/rent    
router.post("/rent", rentItem);

// GET  /api/orders/my      
router.get("/my", getMyOrders);

// GET  /api/orders/:id 
router.get("/:id", getOrderById);

module.exports = router;