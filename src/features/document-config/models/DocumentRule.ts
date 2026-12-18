import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { DocumentRuleType } from "../../common/documentruletype";
import { IssueSeverity } from "../../common/issueseverity";
import { DocumentRule } from "../schemas/DocumentRule";

export { DocumentRule };

DocumentRule.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        applicationTypeId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "application_types", key: "id" },
            onDelete: "CASCADE",
        },
        documentRequirementId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "document_requirements", key: "id" },
            onDelete: "CASCADE",
        },
        fieldKey: { type: DataTypes.STRING(80), allowNull: false },
        label: { type: DataTypes.STRING(120), allowNull: false },
        ruleType: {
            type: DataTypes.ENUM(...Object.values(DocumentRuleType)),
            allowNull: false,
        },
        pattern: { type: DataTypes.STRING(300), allowNull: true },
        config: { type: DataTypes.JSONB, allowNull: true },
        severity: {
            type: DataTypes.ENUM(...Object.values(IssueSeverity)),
            allowNull: false,
            defaultValue: IssueSeverity.MEDIUM,
        },
        message: { type: DataTypes.TEXT, allowNull: true },
        isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
        sequelize,
        modelName: "DocumentRule",
        tableName: "document_rules",
        timestamps: true,
        indexes: [{ fields: ["applicationTypeId"] }, { fields: ["documentRequirementId"] }],
    },
);
