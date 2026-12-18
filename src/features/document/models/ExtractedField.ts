import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { ExtractedField } from "../schemas/ExtractedField";

export { ExtractedField };

ExtractedField.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        documentId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "documents", key: "id" },
            onDelete: "CASCADE",
        },
        fieldKey: { type: DataTypes.STRING(80), allowNull: false },
        fieldLabel: { type: DataTypes.STRING(120), allowNull: false },
        rawValue: { type: DataTypes.TEXT, allowNull: true },
        normalizedValue: { type: DataTypes.STRING(500), allowNull: true },
        confidence: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
        sourcePage: { type: DataTypes.INTEGER, allowNull: true },
        needsManualReview: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        confirmedById: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "users", key: "id" },
            onDelete: "SET NULL",
        },
        confirmedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
        sequelize,
        modelName: "ExtractedField",
        tableName: "extracted_fields",
        timestamps: true,
        indexes: [
            { unique: true, fields: ["documentId", "fieldKey"] },
            { fields: ["fieldKey"] },
        ],
    },
);
