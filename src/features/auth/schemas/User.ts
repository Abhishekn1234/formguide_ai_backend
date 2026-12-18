import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import { UserRole } from "../../common/userroles";
import type { User as UserAttributes } from "../dto/user";
import type { ApplicantProfile } from "../../applicant-profile/schemas/ApplicantProfile";

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>>
    implements UserAttributes
{
    declare id: CreationOptional<number>;
    declare email: string;
    declare password: string;
    declare username: string;
    declare role: UserRole;
    declare profile?: ApplicantProfile;
}
