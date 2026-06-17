const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const User = sequelize.define(
    "User",
    {
        user_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true
        },
        email: {
            type: DataTypes.STRING(255),
            unique: true,
            allowNull: false
        },
        phone: {
            type: DataTypes.STRING(20),
            unique: true,
            allowNull: true
        },
        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: true          
        },
        full_name: {
            type: DataTypes.STRING(150),
            allowNull: false
        },
        avatar_url: {
            type: DataTypes.STRING(500),
            allowNull: true
        },
        gender: {
            type: DataTypes.ENUM("male", "female", "other"),
            allowNull: true
        },
        date_of_birth: {
            type: DataTypes.DATEONLY,
            allowNull: true
        },
        role_id: {
            type: DataTypes.TINYINT.UNSIGNED,
            defaultValue: 1,
            validate: { isIn: [[1, 2]] }
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        },
        is_verified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        //  Google OAuth 
        google_id: {
            type: DataTypes.STRING(255),
            unique: true,
            allowNull: true
        },
        //  Facebook OAuth 
        facebook_id: {
            type: DataTypes.STRING(255),
            unique: true,
            allowNull: true
        },
        auth_provider: {
            type: DataTypes.ENUM("local", "google", "facebook"),
            defaultValue: "local"
        }
    },
    {
        tableName: "users",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: "updated_at"
    }
);

module.exports = User;
