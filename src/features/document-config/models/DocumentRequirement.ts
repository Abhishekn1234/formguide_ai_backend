import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { DocumentRequirement } from "../schemas/DocumentRequirement";

export { DocumentRequirement };

DocumentRequirement.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        applicationTypeId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "application_types", key: "id" },
            onDelete: "CASCADE",
        },
        documentCategoryId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "document_categories", key: "id" },
            onDelete: "RESTRICT",
        },
        title: { type: DataTypes.STRING(200), allowNull: false },
        instructions: { type: DataTypes.TEXT, allowNull: true },
        isRequired: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        acceptedMimeTypes: { type: DataTypes.JSONB, allowNull: false, defaultValue: ["application/pdf", "image/jpeg", "image/png"] },
        maxFileSizeMb: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
        sequelize,
        modelName: "DocumentRequirement",
        tableName: "document_requirements",
        timestamps: true,
    },
);
