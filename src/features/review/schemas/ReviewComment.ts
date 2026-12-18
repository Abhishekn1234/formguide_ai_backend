import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { CommentVisibility } from "../../common/commentvisibility";
import type { User } from "../../auth/schemas/User";
import type { ValidationIssue } from "../../validation/schemas/ValidationIssue";

export class ReviewComment extends Model<
    InferAttributes<ReviewComment>,
    InferCreationAttributes<ReviewComment>
> {
    declare id: CreationOptional<number>;
    declare applicationId: number;
    declare reviewerId: number;
    declare issueId: number | null;
    declare body: string;
    declare visibility: CreationOptional<CommentVisibility>;
    declare resolvedAt: Date | null;
    declare createdAt: CreationOptional<Date>;
    declare reviewer?: User;
    declare issue?: ValidationIssue;
}
