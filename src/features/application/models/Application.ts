import { DataTypes } from "sequelize";
import { ApplicationStatus } from "../../common/applicationstatus";
import { sequelize } from "../../config/db";
import { Application } from "../schemas/Application";

export { Application };

Application.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "users", key: "id" },
            onDelete: "CASCADE",
        },
        applicationTypeId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "application_types", key: "id" },
            onDelete: "RESTRICT",
        },
        data: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
        status: {
            type: DataTypes.ENUM(...Object.values(ApplicationStatus)),
            allowNull: false,
            defaultValue: ApplicationStatus.DRAFT,
        },
        submittedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "Application",
        tableName: "applications",
        timestamps: true,
    },
);
