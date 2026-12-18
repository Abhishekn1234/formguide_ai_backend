import type { AuditAction } from "../../common/auditaction";

export interface AuditEntry {
    actorId: number | null;
    actorRole?: string | null;
    action: AuditAction;
    entityType: string;
    entityId?: string | number | null;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
    ipAddress?: string | null;
    userAgent?: string | null;
}

export interface AuditContext {
    ipAddress: string | null;
    userAgent: string | null;
}
