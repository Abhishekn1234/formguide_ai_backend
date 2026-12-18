import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { FieldDataType } from "../../common/fielddatatype";
import type { DocumentRequirement } from "../../document-config/schemas/DocumentRequirement";

export class FieldMapping extends Model<
    InferAttributes<FieldMapping>,
    InferCreationAttributes<FieldMapping>
> {
    declare id: CreationOptional<number>;
    declare documentRequirementId: number;
    declare targetKey: string;
    declare fieldKey: string;
    declare label: string;
    declare dataType: FieldDataType;
    declare extractorPattern: string | null;
    declare isRequired: CreationOptional<boolean>;
    declare isActive: CreationOptional<boolean>;
    declare sortOrder: CreationOptional<number>;
    declare requirement?: DocumentRequirement;
}
