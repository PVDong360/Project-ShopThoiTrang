const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const Subcategory = require("./Subcategory");

const Product = sequelize.define(
    "Product",
    {
        product_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        subcategory_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
        },
        seller_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        product_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        image_url: {
            type: DataTypes.STRING(500),
            allowNull: false,
        },
        base_price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        rent_price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
        },
        is_rentable: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: "products",
        timestamps: false,
    }
);

// Associations
Subcategory.hasMany(Product, { foreignKey: "subcategory_id", as: "products" });
Product.belongsTo(Subcategory, { foreignKey: "subcategory_id", as: "subcategory" });

module.exports = Product;
