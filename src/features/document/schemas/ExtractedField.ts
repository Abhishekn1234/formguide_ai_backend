import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { Document } from "./Document";
import type { User } from "../../auth/schemas/User";

export class ExtractedField extends Model<
    InferAttributes<ExtractedField>,
    InferCreationAttributes<ExtractedField>
> {
    declare id: CreationOptional<number>;
    declare documentId: number;
    declare fieldKey: string;
    declare fieldLabel: string;
    declare rawValue: string | null;
    declare normalizedValue: string | null;
    declare confidence: number;
    declare sourcePage: number | null;
    declare needsManualReview: CreationOptional<boolean>;
    declare confirmedById: number | null;
    declare confirmedAt: Date | null;
    declare document?: Document;
    declare confirmedBy?: User;
}
