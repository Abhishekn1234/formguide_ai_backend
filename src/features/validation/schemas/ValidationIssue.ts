import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { IssueSeverity } from "../../common/issueseverity";
import type { IssueStatus } from "../../common/issuestatus";
import type { IssueType } from "../../common/issuetype";
import type { Document } from "../../document/schemas/Document";
import type { ExtractedField } from "../../document/schemas/ExtractedField";
import type { User } from "../../auth/schemas/User";
import type { AiExplanation } from "../../ai/schemas/AiExplanation";

export class ValidationIssue extends Model<
    InferAttributes<ValidationIssue>,
    InferCreationAttributes<ValidationIssue>
> {
    declare id: CreationOptional<number>;
    declare applicationId: number;
    declare documentId: number | null;
    declare extractedFieldId: number | null;
    declare checklistItemId: number | null;
    declare documentRuleId: number | null;
    declare fieldKey: string | null;
    declare type: IssueType;
    declare severity: IssueSeverity;
    declare code: string;
    declare message: string;
    declare details: Record<string, unknown> | null;
    declare confidence: number | null;
    declare needsManualReview: CreationOptional<boolean>;
    declare status: CreationOptional<IssueStatus>;
    declare resolvedById: number | null;
    declare resolvedAt: Date | null;
    declare resolutionNote: string | null;
    declare createdAt: CreationOptional<Date>;
    declare document?: Document;
    declare extractedField?: ExtractedField;
    declare resolvedBy?: User;
    declare explanation?: AiExplanation;
}
