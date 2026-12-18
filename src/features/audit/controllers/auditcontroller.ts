import type { Request, Response } from "express";
import { auditService } from "../services/auditservice";
import { parsePagination } from "../../common/validation/parsepagination";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { Application } from "../../application/models/Application";
import { AppError } from "../../common/errors";
import { getAuthenticatedUser as currentUser } from "../../common/http";

export class AuditController {
    async list(req: Request, res: Response): Promise<void> {
        const page = parsePagination(req.query as Record<string, unknown>, 200);

        const result = await auditService.list({
            entityType: typeof req.query.entityType === "string" ? req.query.entityType : undefined,
            entityId: typeof req.query.entityId === "string" ? req.query.entityId : undefined,
            actorId: parsePositiveId(req.query.actorId) ?? undefined,
            action: typeof req.query.action === "string" ? req.query.action : undefined,
            limit: page.limit,
            offset: page.offset,
        });

        res.status(200).json({
            entries: result.rows,
            total: result.count,
            limit: page.limit,
            offset: page.offset,
        });
    }

    async forApplication(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        const application = await Application.findByPk(applicationId);
        if (!application) {
            throw AppError.notFound("Application not found");
        }

        if (
            currentUser(res).role === "applicant" &&
            application.userId !== currentUser(res).id
        ) {
            throw AppError.notFound("Application not found");
        }

        const entries = await auditService.historyFor("application", applicationId);
        res.status(200).json({ entries });
    }
}

export const auditController = new AuditController();
