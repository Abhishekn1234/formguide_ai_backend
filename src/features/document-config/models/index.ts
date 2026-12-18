import { DocumentCategory } from "./DocumentCategory";
import { DocumentRequirement } from "./DocumentRequirement";

DocumentCategory.hasMany(DocumentRequirement, {
    as: "requirements",
    foreignKey: "documentCategoryId",
    onDelete: "RESTRICT",
});
DocumentRequirement.belongsTo(DocumentCategory, {
    as: "category",
    foreignKey: "documentCategoryId",
});
