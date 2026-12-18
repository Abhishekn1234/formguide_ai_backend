import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";

export class RefreshToken extends Model<
    InferAttributes<RefreshToken>,
    InferCreationAttributes<RefreshToken>
> {
    declare id: CreationOptional<number>;
    declare userId: number;
    declare jti: string;
    declare expiresAt: Date;
    declare revokedAt: Date | null;
    declare replacedByJti: string | null;
}
