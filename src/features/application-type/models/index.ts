import { ApplicationType } from "./ApplicationType";
import { ChecklistItem } from "./ChecklistItem";
import { Application } from "../../application/models/Application";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";

ApplicationType.hasMany(Application, {
    as: "applications",
    foreignKey: "applicationTypeId",
    onDelete: "RESTRICT",
});

ApplicationType.hasMany(ChecklistItem, {
    as: "checklist",
    foreignKey: "applicationTypeId",
    onDelete: "CASCADE",
});
ChecklistItem.belongsTo(ApplicationType, {
    as: "applicationType",
    foreignKey: "applicationTypeId",
});

ApplicationType.hasMany(DocumentRequirement, {
    as: "documentRequirements",
    foreignKey: "applicationTypeId",
    onDelete: "CASCADE",
});
DocumentRequirement.belongsTo(ApplicationType, {
    as: "applicationType",
    foreignKey: "applicationTypeId",
});
