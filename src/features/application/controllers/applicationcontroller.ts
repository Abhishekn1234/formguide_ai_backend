import type { Request, Response } from "express";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import { ApplicationService } from "../services/applicationservice";
import { parseApplicationCreate, parseApplicationUpdate } from "../validation/parseapplication";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { AuditAction } from "../../common/auditaction";
import { auditContextFrom, auditService } from "../../audit/services/auditservice";

const service = new ApplicationService();
export class ApplicationController {
    async listMine(_req: Request, res: Response): Promise<void> {
        const applications = await service.listForUser(currentUser(res).id);
        res.status(200).json({ applications });
    }

    async detail(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        const application = await service.getDetail(applicationId, currentUser(res));
        res.status(200).json({ application });
    }

    async create(req: Request, res: Response): Promise<void> {
        const input = parseApplicationCreate(req.body);
        if (!input) {
            res.status(400).json({
                message: "A positive applicationTypeId and an optional data object are required",
            });
            return;
        }

        const application = await service.create(
            currentUser(res).id,
            input.applicationTypeId,
            input.data,
        );
        if (!application) {
            res.status(404).json({ message: "Active application type not found" });
            return;
        }

        await auditService.record({
            actorId: currentUser(res).id,
            actorRole: currentUser(res).role,
            action: AuditAction.APPLICATION_CREATED,
            entityType: "application",
            entityId: application.id,
            after: { applicationTypeId: application.applicationTypeId },
            ...auditContextFrom(req),
        });

        res.status(201).json({ application });
    }

    async updateDraft(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        const input = parseApplicationUpdate(req.body);
        if (!applicationId || !input) {
            res.status(400).json({ message: "A valid application id and data object are required" });
            return;
        }

        const result = await service.updateDraft(currentUser(res).id, applicationId, input);
        if (result === "not_found") {
            res.status(404).json({ message: "Application not found" });
            return;
        }
        if (result === "not_editable") {
            res.status(409).json({
                message: "Only draft applications, or applications awaiting corrections, can be edited",
            });
            return;
        }

        await auditService.record({
            actorId: currentUser(res).id,
            actorRole: currentUser(res).role,
            action: AuditAction.APPLICATION_UPDATED,
            entityType: "application",
            entityId: applicationId,
            after: { data: input.data },
            ...auditContextFrom(req),
        });

        res.status(200).json({ application: result });
    }

    async submit(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        const result = await service.submit(currentUser(res), applicationId);
        if (result === "not_found") {
            res.status(404).json({ message: "Application not found" });
            return;
        }
        if (result === "not_editable") {
            res.status(409).json({
                message: "Only draft applications, or applications awaiting corrections, can be submitted",
            });
            return;
        }
        if (result === "profile_required") {
            res.status(409).json({ message: "Complete your applicant profile before submitting" });
            return;
        }
        if (result === "documents_required") {
            res.status(409).json({ message: "Upload at least one document before submitting" });
            return;
        }

        await auditService.record({
            actorId: currentUser(res).id,
            actorRole: currentUser(res).role,
            action: AuditAction.APPLICATION_SUBMITTED,
            entityType: "application",
            entityId: applicationId,
            ...auditContextFrom(req),
        });

        res.status(200).json({ application: result });
    }

    async history(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        await service.findAccessible(applicationId, currentUser(res));
        const history = await service.historyFor(applicationId);
        res.status(200).json({ history });
    }
}
