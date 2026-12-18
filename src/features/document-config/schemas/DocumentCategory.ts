import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { DocumentRequirement } from "./DocumentRequirement";

export class DocumentCategory extends Model<
    InferAttributes<DocumentCategory>,
    InferCreationAttributes<DocumentCategory>
> {
    declare id: CreationOptional<number>;
    declare name: string;
    declare slug: string;
    declare description: string | null;
    declare isActive: CreationOptional<boolean>;
    declare requirements?: DocumentRequirement[];
}
