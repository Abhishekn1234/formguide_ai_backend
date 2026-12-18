import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { DocumentRuleType } from "../../common/documentruletype";
import type { IssueSeverity } from "../../common/issueseverity";

export class DocumentRule extends Model<
    InferAttributes<DocumentRule>,
    InferCreationAttributes<DocumentRule>
> {
    declare id: CreationOptional<number>;
    declare applicationTypeId: number | null;
    declare documentRequirementId: number | null;
    declare fieldKey: string;
    declare label: string;
    declare ruleType: DocumentRuleType;
    declare pattern: string | null;
    declare config: Record<string, unknown> | null;
    declare severity: IssueSeverity;
    declare message: string | null;
    declare isActive: CreationOptional<boolean>;
    declare sortOrder: CreationOptional<number>;
}
