import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { NotificationType } from "../../common/notificationtype";

export class Notification extends Model<
    InferAttributes<Notification>,
    InferCreationAttributes<Notification>
> {
    declare id: CreationOptional<number>;
    declare userId: number;
    declare type: NotificationType;
    declare title: string;
    declare body: string;
    declare entityType: string | null;
    declare entityId: string | null;
    declare readAt: Date | null;
    declare createdAt: CreationOptional<Date>;
}
