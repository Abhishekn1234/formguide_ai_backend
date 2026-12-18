import type { Request, Response } from "express";
import { validationService } from "../services/validationservice";
import { applicationService } from "../../application/services/applicationservice";
import { aiService } from "../../ai/services/aiservice";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { parseBooleanFlag } from "../../common/validation/parsepagination";
import { parseEnumValue } from "../../common/validation/parseenum";
import { IssueStatus } from "../../common/issuestatus";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import type { ResolveIssueRequestDto } from "../dto/validation";

const parseIssueStatus = (value: unknown): IssueStatus | null => {
    return parseEnumValue(value, Object.values(IssueStatus));
};

export class ValidationController {
    async runForApplication(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        await applicationService.findAccessible(applicationId, currentUser(res));
        const summary = await validationService.run(applicationId, currentUser(res));

        void aiService.explainInBackground(applicationId).catch(() => undefined);

        res.status(200).json({ summary });
    }

    async listIssues(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        await applicationService.findAccessible(applicationId, currentUser(res));

        const issues = await validationService.listIssues(applicationId, {
            status: parseIssueStatus(req.query.status),
            includeResolved: parseBooleanFlag(req.query.includeResolved, false),
        });

        res.status(200).json({ issues });
    }

    async resolveIssue(req: Request, res: Response): Promise<void> {
        const issueId = parsePositiveId(req.params.issueId);
        if (!issueId) {
            res.status(400).json({ message: "Invalid issue id" });
            return;
        }

        const body = (req.body ?? {}) as ResolveIssueRequestDto;
        const status = parseIssueStatus(body.status);

        if (!status || status === IssueStatus.OPEN) {
            res.status(400).json({ message: "status must be 'resolved' or 'waived'" });
            return;
        }

        if (body.note !== undefined && typeof body.note !== "string") {
            res.status(400).json({ message: "note must be a string" });
            return;
        }

        const issue = await validationService.resolveIssue(
            issueId,
            currentUser(res),
            status,
            typeof body.note === "string" && body.note.trim() ? body.note.trim() : null,
        );

        res.status(200).json({ issue });
    }
}

export const validationController = new ValidationController();
