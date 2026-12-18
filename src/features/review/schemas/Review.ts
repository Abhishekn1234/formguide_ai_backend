import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ReviewDecision } from "../../common/reviewdecision";
import type { User } from "../../auth/schemas/User";
import type { Application } from "../../application/schemas/Application";

export class Review extends Model<InferAttributes<Review>, InferCreationAttributes<Review>> {
    declare id: CreationOptional<number>;
    declare applicationId: number;
    declare reviewerId: number;
    declare decision: ReviewDecision;
    declare summary: string | null;
    declare createdAt: CreationOptional<Date>;
    declare reviewer?: User;
    declare application?: Application;
}
