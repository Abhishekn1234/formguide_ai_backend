import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ApplicationType } from "../../application-type/schemas/ApplicationType";
import type { DocumentCategory } from "./DocumentCategory";
import type { DocumentRule } from "./DocumentRule";
import type { FieldMapping } from "../../field-mapping/schemas/FieldMapping";

export class DocumentRequirement extends Model<
    InferAttributes<DocumentRequirement>,
    InferCreationAttributes<DocumentRequirement>
> {
    declare id: CreationOptional<number>;
    declare applicationTypeId: number;
    declare documentCategoryId: number;
    declare title: string;
    declare instructions: string | null;
    declare isRequired: CreationOptional<boolean>;
    declare acceptedMimeTypes: CreationOptional<string[]>;
    declare maxFileSizeMb: CreationOptional<number>;
    declare sortOrder: CreationOptional<number>;
    declare applicationType?: ApplicationType;
    declare category?: DocumentCategory;
    declare fieldMappings?: FieldMapping[];
    declare rules?: DocumentRule[];
}
