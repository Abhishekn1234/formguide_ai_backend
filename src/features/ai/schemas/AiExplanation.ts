import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ValidationIssue } from "../../validation/schemas/ValidationIssue";

export class AiExplanation extends Model<
    InferAttributes<AiExplanation>,
    InferCreationAttributes<AiExplanation>
> {
    declare id: CreationOptional<number>;
    declare issueId: number;
    declare provider: string;
    declare model: string | null;
    declare promptVersion: string;
    declare explanation: string;
    declare suggestion: string | null;
    declare generated: boolean;
    declare confidence: number | null;
    declare createdAt: CreationOptional<Date>;
    declare issue?: ValidationIssue;
}
