import type { Request } from "express";
import { Op, type WhereOptions } from "sequelize";
import { AuditLog } from "../models/AuditLog";
import type { AuditContext, AuditEntry } from "../dto/audit";

export const auditContextFrom = (req: Request): AuditContext => {
    const forwarded = req.header("x-forwarded-for");
    const ipAddress = forwarded ? forwarded.split(",")[0]?.trim() ?? null : req.ip ?? null;
    return {
        ipAddress,
        userAgent: req.header("user-agent")?.slice(0, 300) ?? null,
    };
};

export interface AuditQuery {
    entityType?: string | undefined;
    entityId?: string | undefined;
    actorId?: number | undefined;
    action?: string | undefined;
    limit: number;
    offset: number;
}

export class AuditService {
    async record(entry: AuditEntry): Promise<void> {
        try {
            await AuditLog.create({
                actorId: entry.actorId,
                actorRole: entry.actorRole ?? null,
                action: entry.action,
                entityType: entry.entityType,
                entityId:
                    entry.entityId === undefined || entry.entityId === null
                        ? null
                        : String(entry.entityId),
                before: entry.before ?? null,
                after: entry.after ?? null,
                ipAddress: entry.ipAddress ?? null,
                userAgent: entry.userAgent ?? null,
            });
        } catch (error) {
            console.warn(
                "Audit log write failed:",
                error instanceof Error ? error.message : error,
            );
        }
    }

    async list(query: AuditQuery): Promise<{ rows: AuditLog[]; count: number }> {
        const where: WhereOptions = {};

        if (query.entityType) {
            (where as Record<string, unknown>).entityType = query.entityType;
        }
        if (query.entityId) {
            (where as Record<string, unknown>).entityId = query.entityId;
        }
        if (query.actorId) {
            (where as Record<string, unknown>).actorId = query.actorId;
        }
        if (query.action) {
            (where as Record<string, unknown>).action = query.action;
        }

        return AuditLog.findAndCountAll({
            where,
            order: [["createdAt", "DESC"]],
            limit: query.limit,
            offset: query.offset,
        });
    }

    async historyFor(entityType: string, entityId: number | string): Promise<AuditLog[]> {
        return AuditLog.findAll({
            where: { entityType, entityId: String(entityId) } as WhereOptions,
            order: [["createdAt", "DESC"]],
            limit: 200,
        });
    }

    async actionsBetween(from: Date, to: Date): Promise<Array<{ action: string; total: string }>> {
        const rows = await AuditLog.findAll({
            attributes: [
                "action",
                [AuditLog.sequelize!.fn("COUNT", AuditLog.sequelize!.col("id")), "total"],
            ],
            where: { createdAt: { [Op.between]: [from, to] } } as unknown as WhereOptions,
            group: ["action"],
            raw: true,
        });
        return rows as unknown as Array<{ action: string; total: string }>;
    }
}

export const auditService = new AuditService();
