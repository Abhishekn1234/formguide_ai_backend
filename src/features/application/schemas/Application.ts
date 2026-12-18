import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ApplicationStatus } from "../../common/applicationstatus";
import type { ApplicationType } from "../../application-type/schemas/ApplicationType";
import type { User } from "../../auth/schemas/User";
import type { Document } from "../../document/schemas/Document";
import type { ValidationIssue } from "../../validation/schemas/ValidationIssue";
import type { ReviewComment } from "../../review/schemas/ReviewComment";
import type { Review } from "../../review/schemas/Review";

export class Application extends Model<
    InferAttributes<Application>,
    InferCreationAttributes<Application>
> {
    declare id: CreationOptional<number>;
    declare userId: number;
    declare applicationTypeId: number;
    declare data: Record<string, unknown>;
    declare status: ApplicationStatus;
    declare submittedAt: Date | null;
    declare createdAt: CreationOptional<Date>;
    declare applicationType?: ApplicationType;
    declare applicant?: User;
    declare documents?: Document[];
    declare issues?: ValidationIssue[];
    declare comments?: ReviewComment[];
    declare reviews?: Review[];
}
