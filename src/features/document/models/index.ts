import { Document } from "./Document";
import { DocumentExtraction } from "./DocumentExtraction";
import { ExtractedField } from "./ExtractedField";
import { Application } from "../../application/models/Application";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";
import { User } from "../../auth/models/User";

Application.hasMany(Document, {
    as: "documents",
    foreignKey: "applicationId",
    onDelete: "CASCADE",
});
Document.belongsTo(Application, {
    as: "application",
    foreignKey: "applicationId",
});

DocumentRequirement.hasMany(Document, {
    as: "documents",
    foreignKey: "documentRequirementId",
    onDelete: "RESTRICT",
});
Document.belongsTo(DocumentRequirement, {
    as: "requirement",
    foreignKey: "documentRequirementId",
});

User.hasMany(Document, {
    as: "uploadedDocuments",
    foreignKey: "uploadedById",
    onDelete: "RESTRICT",
});
Document.belongsTo(User, {
    as: "uploadedBy",
    foreignKey: "uploadedById",
});

Document.hasOne(DocumentExtraction, {
    as: "extraction",
    foreignKey: "documentId",
    onDelete: "CASCADE",
});
DocumentExtraction.belongsTo(Document, {
    as: "document",
    foreignKey: "documentId",
});

Document.hasMany(ExtractedField, {
    as: "fields",
    foreignKey: "documentId",
    onDelete: "CASCADE",
});
ExtractedField.belongsTo(Document, {
    as: "document",
    foreignKey: "documentId",
});

User.hasMany(ExtractedField, {
    as: "confirmedFields",
    foreignKey: "confirmedById",
    onDelete: "SET NULL",
});
ExtractedField.belongsTo(User, {
    as: "confirmedBy",
    foreignKey: "confirmedById",
});
