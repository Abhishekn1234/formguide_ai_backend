import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { NotificationType } from "../../common/notificationtype";
import { Notification } from "../schemas/Notification";

export { Notification };

Notification.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "users", key: "id" },
            onDelete: "CASCADE",
        },
        type: { type: DataTypes.ENUM(...Object.values(NotificationType)), allowNull: false },
        title: { type: DataTypes.STRING(200), allowNull: false },
        body: { type: DataTypes.TEXT, allowNull: false },
        entityType: { type: DataTypes.STRING(40), allowNull: true },
        entityId: { type: DataTypes.STRING(64), allowNull: true },
        readAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "Notification",
        tableName: "notifications",
        timestamps: true,
        updatedAt: false,
        indexes: [{ fields: ["userId", "readAt"] }],
    },
);
