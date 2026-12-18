import type { Request, Response } from "express";
import { reviewService } from "../services/reviewservice";
import { applicationService } from "../../application/services/applicationservice";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { parsePagination } from "../../common/validation/parsepagination";
import { ApplicationStatus } from "../../common/applicationstatus";
import { ReviewDecision } from "../../common/reviewdecision";
import { CommentVisibility } from "../../common/commentvisibility";
import { parseEnumValue } from "../../common/validation/parseenum";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import type {
    AddReviewCommentRequestDto,
    ReviewDecisionRequestDto,
} from "../dto/review";

const parseStatus = (value: unknown): ApplicationStatus | null => {
    return parseEnumValue(value, Object.values(ApplicationStatus));
};

const parseDecision = (value: unknown): ReviewDecision | null => {
    return parseEnumValue(value, Object.values(ReviewDecision));
};

const parseVisibility = (value: unknown): CommentVisibility => {
    return (
        parseEnumValue(value, Object.values(CommentVisibility)) ??
        CommentVisibility.APPLICANT
    );
};

export class ReviewController {
    async queue(req: Request, res: Response): Promise<void> {
        const page = parsePagination(req.query as Record<string, unknown>);
        const result = await reviewService.queue(
            {
                status: parseStatus(req.query.status),
                applicationTypeId: parsePositiveId(req.query.applicationTypeId),
            },
            page,
        );

        res.status(200).json({
            applications: result.applications,
            total: result.total,
            limit: page.limit,
            offset: page.offset,
        });
    }

    async comments(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        await applicationService.findAccessible(applicationId, currentUser(res));
        const comments = await reviewService.listComments(applicationId, currentUser(res));
        res.status(200).json({ comments });
    }

    async addComment(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        const body = (req.body ?? {}) as AddReviewCommentRequestDto;

        if (typeof body.body !== "string" || !body.body.trim()) {
            res.status(400).json({ message: "body is required" });
            return;
        }

        const comment = await reviewService.addComment(
            applicationId,
            currentUser(res),
            body.body.trim().slice(0, 4000),
            parseVisibility(body.visibility),
            parsePositiveId(body.issueId),
        );

        res.status(201).json({ comment });
    }

    async resolveComment(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        const commentId = parsePositiveId(req.params.commentId);
        if (!applicationId || !commentId) {
            res.status(400).json({ message: "Invalid application or comment id" });
            return;
        }

        const comment = await reviewService.resolveComment(
            applicationId,
            commentId,
            currentUser(res),
        );
        res.status(200).json({ comment });
    }

    async decide(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        const body = (req.body ?? {}) as ReviewDecisionRequestDto;

        const decision = parseDecision(body.decision);
        if (!decision) {
            res.status(400).json({
                message: "decision must be one of: approved, rejected, changes_requested",
            });
            return;
        }

        if (body.summary !== undefined && typeof body.summary !== "string") {
            res.status(400).json({ message: "summary must be a string" });
            return;
        }

        if (body.comment !== undefined && typeof body.comment !== "string") {
            res.status(400).json({ message: "comment must be a string" });
            return;
        }

        const result = await reviewService.decide(applicationId, currentUser(res), {
            decision,
            summary: typeof body.summary === "string" && body.summary.trim() ? body.summary.trim() : null,
            comment: typeof body.comment === "string" && body.comment.trim() ? body.comment.trim() : null,
            commentVisibility: parseVisibility(body.commentVisibility),
        });

        res.status(200).json({
            application: {
                id: result.application.id,
                status: result.application.status,
            },
            review: result.review,
        });
    }

    async reviewHistory(req: Request, res: Response): Promise<void> {
        const applicationId = parsePositiveId(req.params.applicationId);
        if (!applicationId) {
            res.status(400).json({ message: "Invalid application id" });
            return;
        }

        await applicationService.findAccessible(applicationId, currentUser(res));
        const reviews = await reviewService.historyFor(applicationId);
        res.status(200).json({ reviews });
    }
}

export const reviewController = new ReviewController();
