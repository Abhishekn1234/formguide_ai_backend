import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { RefreshToken } from "../schemas/RefreshToken";

export { RefreshToken };

RefreshToken.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "users", key: "id" },
            onDelete: "CASCADE",
        },
        jti: { type: DataTypes.STRING(64), allowNull: false, unique: true },
        expiresAt: { type: DataTypes.DATE, allowNull: false },
        revokedAt: { type: DataTypes.DATE, allowNull: true },
        replacedByJti: { type: DataTypes.STRING(64), allowNull: true },
    },
    {
        sequelize,
        modelName: "RefreshToken",
        tableName: "refresh_tokens",
        timestamps: true,
        updatedAt: false,
        indexes: [{ fields: ["userId"] }, { fields: ["expiresAt"] }],
    },
);
