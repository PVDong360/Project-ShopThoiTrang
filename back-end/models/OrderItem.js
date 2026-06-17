const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const Order = require("./Order");
const Product = require("./Product");
const ProductVariant = require("./ProductVariant");

const OrderItem = sequelize.define(
    "OrderItem",
    {
        order_item_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        order_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        seller_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        product_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        variant_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
        },
        item_type: {
            type: DataTypes.ENUM("buy", "rent"),
            allowNull: false,
        },
        quantity: {
            type: DataTypes.TINYINT.UNSIGNED,
            allowNull: false,
            defaultValue: 1,
        },
        total_price: {
            type: DataTypes.DECIMAL(12, 0),
            allowNull: false,
        },
        rent_start_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },
        rent_end_date: {
            type: DataTypes.DATEONLY,
            allowNull: true,
        },
    },
    {
        tableName: "order_items",
        timestamps: false,
    }
);

// Associations – guard chống duplicate khi module bị require nhiều lần
if (!Order.associations?.items) {
    Order.hasMany(OrderItem, { foreignKey: "order_id", as: "items" });
}
if (!OrderItem.associations?.order) {
    OrderItem.belongsTo(Order, { foreignKey: "order_id", as: "order" });
}
if (!OrderItem.associations?.product) {
    OrderItem.belongsTo(Product, { foreignKey: "product_id", as: "product" });
}
if (!OrderItem.associations?.variant) {
    OrderItem.belongsTo(ProductVariant, { foreignKey: "variant_id", as: "variant" });
}

module.exports = OrderItem;