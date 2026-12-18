import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { ChecklistItem } from "../schemas/ChecklistItem";

export { ChecklistItem };

ChecklistItem.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        applicationTypeId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "application_types", key: "id" },
            onDelete: "CASCADE",
        },
        label: { type: DataTypes.STRING(200), allowNull: false },
        description: { type: DataTypes.TEXT, allowNull: true },
        isRequired: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    { sequelize, modelName: "ChecklistItem", tableName: "checklist_items", timestamps: true },
);
