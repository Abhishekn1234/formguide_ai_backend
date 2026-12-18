import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ChecklistItem } from "./ChecklistItem";
import type { DocumentRequirement } from "../../document-config/schemas/DocumentRequirement";

export class ApplicationType extends Model<InferAttributes<ApplicationType>, InferCreationAttributes<ApplicationType>> {
    declare id: CreationOptional<number>;
    declare name: string;
    declare slug: string;
    declare description: string | null;
    declare isActive: CreationOptional<boolean>;
    declare checklist?: ChecklistItem[];
    declare documentRequirements?: DocumentRequirement[];
}
