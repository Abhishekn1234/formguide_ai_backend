import { DataTypes } from "sequelize";
import { sequelize } from "../../config/db";
import { IssueSeverity } from "../../common/issueseverity";
import { IssueStatus } from "../../common/issuestatus";
import { IssueType } from "../../common/issuetype";
import { ValidationIssue } from "../schemas/ValidationIssue";

export { ValidationIssue };

ValidationIssue.init(
    {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        applicationId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: "applications", key: "id" },
            onDelete: "CASCADE",
        },
        documentId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "documents", key: "id" },
            onDelete: "CASCADE",
        },
        extractedFieldId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "extracted_fields", key: "id" },
            onDelete: "CASCADE",
        },
        checklistItemId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "checklist_items", key: "id" },
            onDelete: "CASCADE",
        },
        documentRuleId: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "document_rules", key: "id" },
            onDelete: "SET NULL",
        },
        fieldKey: { type: DataTypes.STRING(80), allowNull: true },
        type: { type: DataTypes.ENUM(...Object.values(IssueType)), allowNull: false },
        severity: { type: DataTypes.ENUM(...Object.values(IssueSeverity)), allowNull: false },
        code: { type: DataTypes.STRING(80), allowNull: false },
        message: { type: DataTypes.TEXT, allowNull: false },
        details: { type: DataTypes.JSONB, allowNull: true },
        confidence: { type: DataTypes.FLOAT, allowNull: true },
        needsManualReview: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
        status: {
            type: DataTypes.ENUM(...Object.values(IssueStatus)),
            allowNull: false,
            defaultValue: IssueStatus.OPEN,
        },
        resolvedById: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: "users", key: "id" },
            onDelete: "SET NULL",
        },
        resolvedAt: { type: DataTypes.DATE, allowNull: true },
        resolutionNote: { type: DataTypes.TEXT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
    },
    {
        sequelize,
        modelName: "ValidationIssue",
        tableName: "validation_issues",
        timestamps: true,
        updatedAt: false,
        indexes: [
            { fields: ["applicationId", "status"] },
            { fields: ["type"] },
            { fields: ["documentId"] },
        ],
    },
);
