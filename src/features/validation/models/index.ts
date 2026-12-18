import { ValidationIssue } from "./ValidationIssue";
import { Application } from "../../application/models/Application";
import { Document } from "../../document/models/Document";
import { ExtractedField } from "../../document/models/ExtractedField";
import { ChecklistItem } from "../../application-type/models/ChecklistItem";
import { DocumentRule } from "../../document-config/models/DocumentRule";
import { User } from "../../auth/models/User";

Application.hasMany(ValidationIssue, {
    as: "issues",
    foreignKey: "applicationId",
    onDelete: "CASCADE",
});
ValidationIssue.belongsTo(Application, {
    as: "application",
    foreignKey: "applicationId",
});

Document.hasMany(ValidationIssue, {
    as: "issues",
    foreignKey: "documentId",
    onDelete: "CASCADE",
});
ValidationIssue.belongsTo(Document, {
    as: "document",
    foreignKey: "documentId",
});

ExtractedField.hasMany(ValidationIssue, {
    as: "issues",
    foreignKey: "extractedFieldId",
    onDelete: "CASCADE",
});
ValidationIssue.belongsTo(ExtractedField, {
    as: "extractedField",
    foreignKey: "extractedFieldId",
});

ChecklistItem.hasMany(ValidationIssue, {
    as: "issues",
    foreignKey: "checklistItemId",
    onDelete: "CASCADE",
});
ValidationIssue.belongsTo(ChecklistItem, {
    as: "checklistItem",
    foreignKey: "checklistItemId",
});

DocumentRule.hasMany(ValidationIssue, {
    as: "issues",
    foreignKey: "documentRuleId",
    onDelete: "SET NULL",
});
ValidationIssue.belongsTo(DocumentRule, {
    as: "rule",
    foreignKey: "documentRuleId",
});

User.hasMany(ValidationIssue, {
    as: "resolvedIssues",
    foreignKey: "resolvedById",
    onDelete: "SET NULL",
});
ValidationIssue.belongsTo(User, {
    as: "resolvedBy",
    foreignKey: "resolvedById",
});
