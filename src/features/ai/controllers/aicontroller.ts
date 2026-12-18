import type { Request, Response } from "express";
import { aiService } from "../services/aiservice";
import { applicationService } from "../../application/services/applicationservice";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { parseBooleanFlag } from "../../common/validation/parsepagination";
import { aiClient } from "../../../integrations/ai/client";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import type {
    ExplainApplicationRequestDto,
    ExplainIssueRequestDto,
} from "../dto/ai";

export class AiController {
    status(_req: Request, res: Response): void {
        res.status(200).json({
            provider: aiClient.provider,
            model: aiClient.model,
            available: aiClient.available,
            mode: aiClient.available ? "ai" : "template",
        });
    }

    async explainIssue(req: Request, res: Response): Promise<void> {
        const issueId = parsePositiveId(req.params.issueId);
        if (!issueId) {
            res.status(400).json({ message: "Invalid issue id" });
            return;
        }

        const body = (req.body ?? {}) as ExplainIssueRequestDto;
        const regenerate = parseBooleanFlag(body.regenerate, false);

        const explanation = await aiService.explainIssue(issueId, currentUser(res), regenerate);
        res.status(200).json({ explanation });
    }

    async explainApplication(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        await applicationService.findAccessible(applicationId, currentUser(res));

        const body = (req.body ?? {}) as ExplainApplicationRequestDto;
        const requested = typeof body.limit === "number" ? body.limit : 5;
        const limit = Math.min(Math.max(Math.trunc(requested), 1), 20);

        const explanations = await aiService.explainApplication(
            applicationId,
            currentUser(res),
            limit,
        );

        res.status(200).json({ explanations });
    }

    async listExplanations(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        await applicationService.findAccessible(applicationId, currentUser(res));
        const explanations = await aiService.listForApplication(applicationId);
        res.status(200).json({ explanations });
    }
}

export const aiController = new AiController();
