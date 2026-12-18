import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { ApplicationStatus } from "../../common/applicationstatus";
import { ApplicationStatusHistory } from "../schemas/ApplicationStatusHistory";

export { ApplicationStatusHistory };

ApplicationStatusHistory.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        applicationId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "applications", key: "id" },
            onDelete: "CASCADE",
        },
        fromStatus: {
            type: DataTypes.ENUM(...Object.values(ApplicationStatus)),
            allowNull: true,
        },
        toStatus: {
            type: DataTypes.ENUM(...Object.values(ApplicationStatus)),
            allowNull: false,
        },
        actorId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "users", key: "id" },
            onDelete: "SET NULL",
        },
        reason: { type: DataTypes.TEXT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "ApplicationStatusHistory",
        tableName: "application_status_history",
        timestamps: true,
        updatedAt: false,
        indexes: [{ fields: ["applicationId"] }],
    },
);
