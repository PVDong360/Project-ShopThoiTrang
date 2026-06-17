const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const OTP = sequelize.define(
    "OTP",
    {
        otp_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true
        },
        user_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false
        },
        otp_code: {
            type: DataTypes.STRING(10),
            allowNull: false
        },
        purpose: {
            type: DataTypes.ENUM("register", "forgot_password", "phone_verify", "2fa"),
            allowNull: false
        },
        expired_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
        is_used: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        }
    },
    {
        tableName: "otp_verifications",
        timestamps: true,
        createdAt: "created_at",
        updatedAt: false
    }
);

module.exports = OTP;