import { FieldMapping } from "./FieldMapping";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";

DocumentRequirement.hasMany(FieldMapping, {
    as: "fieldMappings",
    foreignKey: "documentRequirementId",
    onDelete: "CASCADE",
});
FieldMapping.belongsTo(DocumentRequirement, {
    as: "requirement",
    foreignKey: "documentRequirementId",
});
