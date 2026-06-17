const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Order = sequelize.define(
    "Order",
    {
        order_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        buyer_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        order_type: {
            type: DataTypes.ENUM("buy", "rent"),
            allowNull: false,
        },
        total_price: {
            type: DataTypes.DECIMAL(14, 0),
            allowNull: false,
            defaultValue: 0,
        },
        address_receive: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
        updated_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: "orders",
        timestamps: false,
    }
);

module.exports = Order;