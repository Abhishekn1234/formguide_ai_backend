import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { DocumentStatus } from "../../common/documentstatus";
import type { User } from "../../auth/schemas/User";
import type { DocumentExtraction } from "./DocumentExtraction";
import type { ExtractedField } from "./ExtractedField";
import type { DocumentRequirement } from "../../document-config/schemas/DocumentRequirement";

export class Document extends Model<
    InferAttributes<Document>,
    InferCreationAttributes<Document>
> {
    declare id: CreationOptional<number>;
    declare applicationId: number;
    declare documentRequirementId: number;
    declare uploadedById: number;
    declare originalName: string;
    declare storageKey: string;
    declare mimeType: string;
    declare sizeBytes: number;
    declare checksum: string;
    declare status: CreationOptional<DocumentStatus>;
    declare createdAt: CreationOptional<Date>;
    declare updatedAt: CreationOptional<Date>;
    declare uploadedBy?: User;
    declare requirement?: DocumentRequirement;
    declare extraction?: DocumentExtraction;
    declare fields?: ExtractedField[];
}
