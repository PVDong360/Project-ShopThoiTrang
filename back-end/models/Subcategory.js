const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const Category = require("./Category");

const Subcategory = sequelize.define(
    "Subcategory",
    {
        subcategory_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        category_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        subcategory_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
    },
    {
        tableName: "subcategories",
        timestamps: false,
    }
);

// Association
Category.hasMany(Subcategory, { foreignKey: "category_id", as: "subcategories" });
Subcategory.belongsTo(Category, { foreignKey: "category_id", as: "category" });

module.exports = Subcategory;
