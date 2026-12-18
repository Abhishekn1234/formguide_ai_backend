import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { AuditAction } from "../../common/auditaction";
import { AuditLog } from "../schemas/AuditLog";

export { AuditLog };

AuditLog.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        actorId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "users", key: "id" },
            onDelete: "SET NULL",
        },
        actorRole: { type: DataTypes.STRING(30), allowNull: true },
        action: { type: DataTypes.ENUM(...Object.values(AuditAction)), allowNull: false },
        entityType: { type: DataTypes.STRING(40), allowNull: false },
        entityId: { type: DataTypes.STRING(64), allowNull: true },
        before: { type: DataTypes.JSONB, allowNull: true },
        after: { type: DataTypes.JSONB, allowNull: true },
        ipAddress: { type: DataTypes.STRING(60), allowNull: true },
        userAgent: { type: DataTypes.STRING(300), allowNull: true },
    },
    {
        sequelize,
        modelName: "AuditLog",
        tableName: "audit_logs",
        timestamps: true,
        updatedAt: false,
        indexes: [
            { fields: ["entityType", "entityId"] },
            { fields: ["actorId"] },
            { fields: ["createdAt"] },
        ],
    },
);
