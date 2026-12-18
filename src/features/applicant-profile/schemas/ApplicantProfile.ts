import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { User } from "../../auth/schemas/User";

export class ApplicantProfile extends Model<InferAttributes<ApplicantProfile>, InferCreationAttributes<ApplicantProfile>> {
    declare id: CreationOptional<number>;
    declare userId: number;
    declare firstName: string | null;
    declare lastName: string | null;
    declare dateOfBirth: string | null;
    declare phoneNumber: string | null;
    declare addressLine1: string | null;
    declare addressLine2: string | null;
    declare city: string | null;
    declare state: string | null;
    declare postalCode: string | null;
    declare country: string | null;
    declare user?: User;
}
