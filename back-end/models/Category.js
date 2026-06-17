const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Category = sequelize.define(
    "Category",
    {
        category_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        category_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
    },
    {
        tableName: "categories",
        timestamps: false,
    }
);

module.exports = Category;
