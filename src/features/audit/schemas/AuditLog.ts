import { CreationOptional, InferAttributes, InferCreationAttributes, Model } from "sequelize";
import type { AuditAction } from "../../common/auditaction";
import type { User } from "../../auth/schemas/User";

export class AuditLog extends Model<InferAttributes<AuditLog>, InferCreationAttributes<AuditLog>> {
    declare id: CreationOptional<number>;
    declare actorId: number | null;
    declare actorRole: string | null;
    declare action: AuditAction;
    declare entityType: string;
    declare entityId: string | null;
    declare before: Record<string, unknown> | null;
    declare after: Record<string, unknown> | null;
    declare ipAddress: string | null;
    declare userAgent: string | null;
    declare actor?: User;
}
