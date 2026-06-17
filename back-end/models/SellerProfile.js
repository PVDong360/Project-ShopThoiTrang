const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const SellerProfile = sequelize.define(
    "SellerProfile",
    {
        seller_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
        },
        user_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            unique: true,
        },
        shop_name: {
            type: DataTypes.STRING(200),
            allowNull: false,
        },
        shop_logo_url: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        shop_description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        verify_status: {
            type: DataTypes.ENUM("pending", "approved", "rejected"),
            defaultValue: "pending",
        },
    },
    {
        tableName: "seller_profiles",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: false,
    }
);

module.exports = SellerProfile;