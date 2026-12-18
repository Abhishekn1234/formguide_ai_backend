import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { FieldDataType } from "../../common/fielddatatype";
import { FieldMapping } from "../schemas/FieldMapping";

export { FieldMapping };

FieldMapping.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        documentRequirementId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "document_requirements", key: "id" },
            onDelete: "CASCADE",
        },
        targetKey: { type: DataTypes.STRING(80), allowNull: false },
        fieldKey: { type: DataTypes.STRING(80), allowNull: false },
        label: { type: DataTypes.STRING(120), allowNull: false },
        dataType: {
            type: DataTypes.ENUM(...Object.values(FieldDataType)),
            allowNull: false,
            defaultValue: FieldDataType.TEXT,
        },
        extractorPattern: { type: DataTypes.STRING(500), allowNull: true },
        isRequired: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
        sequelize,
        modelName: "FieldMapping",
        tableName: "field_mappings",
        timestamps: true,
        indexes: [
            { unique: true, fields: ["documentRequirementId", "fieldKey"] },
            { fields: ["targetKey"] },
        ],
    },
);
