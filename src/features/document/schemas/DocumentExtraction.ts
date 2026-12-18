import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ExtractionStatus } from "../../common/extractionstatus";
import type { Document } from "./Document";
import type { ExtractedField } from "./ExtractedField";

export class DocumentExtraction extends Model<
    InferAttributes<DocumentExtraction>,
    InferCreationAttributes<DocumentExtraction>
> {
    declare id: CreationOptional<number>;
    declare documentId: number;
    declare engine: string;
    declare rawText: string | null;
    declare textLength: number;
    declare pageCount: number;
    declare classification: string | null;
    declare classificationConfidence: number | null;
    declare confidence: number | null;
    declare status: ExtractionStatus;
    declare errorMessage: string | null;
    declare processedAt: Date | null;
    declare document?: Document;
    declare fields?: ExtractedField[];
}
