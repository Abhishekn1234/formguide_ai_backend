import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { ApplicationStatus } from "../../common/applicationstatus";
import type { User } from "../../auth/schemas/User";

export class ApplicationStatusHistory extends Model<
    InferAttributes<ApplicationStatusHistory>,
    InferCreationAttributes<ApplicationStatusHistory>
> {
    declare id: CreationOptional<number>;
    declare applicationId: number;
    declare fromStatus: ApplicationStatus | null;
    declare toStatus: ApplicationStatus;
    declare actorId: number | null;
    declare reason: string | null;
    declare createdAt: CreationOptional<Date>;
    declare actor?: User;
}
