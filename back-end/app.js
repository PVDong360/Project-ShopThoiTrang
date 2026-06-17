const express        = require("express");
const cors           = require("cors");
const path           = require("path");
const authRoutes     = require("./routes/authRoutes");
const productRoutes  = require("./routes/productRoutes");
const orderRoutes    = require("./routes/orderRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/images", express.static(path.join(__dirname, "public", "images")));

//  Routes 
app.use("/api/auth",    authRoutes);
app.use("/api",         productRoutes);
app.use("/api/orders",  orderRoutes);
app.use("/api",         wishlistRoutes);

//  check
app.get("/", (req, res) => {
    res.json({ success: true, message: "CST Shop Backend đang hoạt động " });
});

module.exports = app;