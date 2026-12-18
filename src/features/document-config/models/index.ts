import { DocumentCategory } from "./DocumentCategory";
import { DocumentRequirement } from "./DocumentRequirement";
import { DocumentRule } from "./DocumentRule";
import { ApplicationType } from "../../application-type/models/ApplicationType";

DocumentCategory.hasMany(DocumentRequirement, {
    as: "requirements",
    foreignKey: "documentCategoryId",
    onDelete: "RESTRICT",
});
DocumentRequirement.belongsTo(DocumentCategory, {
    as: "category",
    foreignKey: "documentCategoryId",
});

DocumentRequirement.hasMany(DocumentRule, {
    as: "rules",
    foreignKey: "documentRequirementId",
    onDelete: "CASCADE",
});
DocumentRule.belongsTo(DocumentRequirement, {
    as: "requirement",
    foreignKey: "documentRequirementId",
});

ApplicationType.hasMany(DocumentRule, {
    as: "documentRules",
    foreignKey: "applicationTypeId",
    onDelete: "CASCADE",
});
DocumentRule.belongsTo(ApplicationType, {
    as: "applicationType",
    foreignKey: "applicationTypeId",
});
