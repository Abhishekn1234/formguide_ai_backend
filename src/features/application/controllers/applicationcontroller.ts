import type { Request, Response } from "express";
import type { AuthenticatedUser } from "../../auth/dto/user";
import { ApplicationService } from "../services/applicationservice";
import { parseApplicationCreate, parseApplicationUpdate } from "../validation/parseapplication";
import { parsePositiveId } from "../../common/validation/parsepositiveid";

const service = new ApplicationService();
const currentUser = (res: Response): AuthenticatedUser =>
    res.locals.authUser as AuthenticatedUser;

export class ApplicationController {
    async listMine(_req: Request, res: Response): Promise<void> {
        const applications = await service.listForUser(currentUser(res).id);
        res.status(200).json({ applications });
    }

    async getMine(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        const application = await service.getForUser(currentUser(res).id, applicationId);
        if (!application) {
            res.status(404).json({ message: "Application not found" });
            return;
        }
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
            res.status(409).json({ message: "Only draft applications can be edited" });
            return;
        }
        res.status(200).json({ application: result });
    }

    async submit(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        const result = await service.submit(currentUser(res).id, applicationId);
        if (result === "not_found") {
            res.status(404).json({ message: "Application not found" });
            return;
        }
        if (result === "not_editable") {
            res.status(409).json({ message: "Only draft applications can be submitted" });
            return;
        }
        if (result === "profile_required") {
            res.status(409).json({ message: "Complete your applicant profile before submitting" });
            return;
        }
        res.status(200).json({ application: result });
    }
}
