import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import { ApplicationStatus } from "../../common/applicationstatus";
import type { ApplicationType } from "../../application-type/schemas/ApplicationType";

export class Application extends Model<
    InferAttributes<Application>,
    InferCreationAttributes<Application>
> {
    declare id: CreationOptional<number>;
    declare userId: number;
    declare applicationTypeId: number;
    declare data: Record<string, unknown>;
    declare status: CreationOptional<ApplicationStatus>;
    declare submittedAt: Date | null;
    declare applicationType?: ApplicationType;
}
