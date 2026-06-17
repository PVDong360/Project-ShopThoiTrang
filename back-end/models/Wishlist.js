const { DataTypes } = require("sequelize");
const sequelize     = require("../config/db");

const Wishlist = sequelize.define("Wishlist", {
    wishlist_id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    user_id:     { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    product_id:  { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    added_at:    { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
    tableName:  "wishlists",
    timestamps: false,
});

const User    = require("./User");
const Product = require("./Product");

if (!Wishlist.associations?.user) {
    Wishlist.belongsTo(User,    { foreignKey: "user_id",    as: "user"    });
}
if (!Wishlist.associations?.product) {
    Wishlist.belongsTo(Product, { foreignKey: "product_id", as: "product" });
}

module.exports = Wishlist;