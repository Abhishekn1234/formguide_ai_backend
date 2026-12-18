import { AiExplanation } from "./AiExplanation";
import { ValidationIssue } from "../../validation/models/ValidationIssue";

ValidationIssue.hasOne(AiExplanation, {
    as: "explanation",
    foreignKey: "issueId",
    onDelete: "CASCADE",
});
AiExplanation.belongsTo(ValidationIssue, {
    as: "issue",
    foreignKey: "issueId",
});
