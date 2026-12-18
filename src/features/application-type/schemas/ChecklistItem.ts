import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ApplicationType } from "./ApplicationType";

export class ChecklistItem extends Model<InferAttributes<ChecklistItem>, InferCreationAttributes<ChecklistItem>> {
    declare id: CreationOptional<number>;
    declare applicationTypeId: number;
    declare label: string;
    declare description: string | null;
    declare isRequired: CreationOptional<boolean>;
    declare sortOrder: CreationOptional<number>;
    declare applicationType?: ApplicationType;
}
