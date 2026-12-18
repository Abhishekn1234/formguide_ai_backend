import { Op, type WhereOptions } from "sequelize";
import { Application } from "../../application/models/Application";
import { ApplicationType } from "../../application-type/models/ApplicationType";
import { User } from "../../auth/models/User";
import { ValidationIssue } from "../../validation/models/ValidationIssue";
import { Review } from "../models/Review";
import { ReviewComment } from "../models/ReviewComment";
import { ReviewDecision } from "../../common/reviewdecision";
import { CommentVisibility } from "../../common/commentvisibility";
import { ApplicationStatus } from "../../common/applicationstatus";
import { IssueSeverity } from "../../common/issueseverity";
import { IssueStatus } from "../../common/issuestatus";
import { UserRole } from "../../common/userroles";
import { NotificationType } from "../../common/notificationtype";
import { AuditAction } from "../../common/auditaction";
import { AppError } from "../../common/errors";
import { statusService } from "../../application/services/statusservice";
import { notificationService } from "../../notification/services/notificationservice";
import { auditService } from "../../audit/services/auditservice";
import type { AuthenticatedUser } from "../../auth/dto/user";

const REVIEWABLE_STATUSES = [
    ApplicationStatus.SUBMITTED,
    ApplicationStatus.PROCESSING,
    ApplicationStatus.UNDER_REVIEW,
];

export interface DecisionInput {
    decision: ReviewDecision;
    summary: string | null;
    comment: string | null;
    commentVisibility: CommentVisibility;
}

export interface QueueRow {
    id: number;
    status: ApplicationStatus;
    createdAt: Date | null;
    submittedAt: Date | null;
    applicationType: { id: number; name: string } | null;
    applicant: { id: number; username: string; email: string } | null;
    openIssues: number;
    criticalIssues: number;
    needsManualReview: number;
}

export class ReviewService {
    async queue(
        filter: { status: ApplicationStatus | null; applicationTypeId: number | null },
        page: { limit: number; offset: number },
    ): Promise<{ applications: QueueRow[]; total: number }> {
        const where: Record<string, unknown> = {
            status: filter.status ?? { [Op.in]: REVIEWABLE_STATUSES },
        };
        if (filter.applicationTypeId) where.applicationTypeId = filter.applicationTypeId;

        const { rows, count } = await Application.findAndCountAll({
            where: where as WhereOptions,
            include: [
                { model: ApplicationType, as: "applicationType", required: false },
                {
                    model: User,
                    as: "applicant",
                    required: false,
                    attributes: ["id", "username", "email"],
                },
                {
                    model: ValidationIssue,
                    as: "issues",
                    required: false,
                    where: { status: IssueStatus.OPEN } as WhereOptions,
                    attributes: ["id", "severity", "needsManualReview"],
                },
            ],
            order: [
                ["submittedAt", "ASC"],
                ["createdAt", "ASC"],
            ],
            limit: page.limit,
            offset: page.offset,
            distinct: true,
        });

        const applications = rows.map((application) => {
            const issues = application.issues ?? [];
            return {
                id: application.id,
                status: application.status,
                createdAt: application.createdAt ?? null,
                submittedAt: application.submittedAt,
                applicationType: application.applicationType
                    ? { id: application.applicationType.id, name: application.applicationType.name }
                    : null,
                applicant: application.applicant
                    ? {
                          id: application.applicant.id,
                          username: application.applicant.username,
                          email: application.applicant.email,
                      }
                    : null,
                openIssues: issues.length,
                criticalIssues: issues.filter((issue) => issue.severity === IssueSeverity.CRITICAL).length,
                needsManualReview: issues.filter((issue) => issue.needsManualReview).length,
            };
        });

        return { applications, total: count };
    }

    async addComment(
        applicationId: number,
        reviewer: AuthenticatedUser,
        body: string,
        visibility: CommentVisibility,
        issueId: number | null,
    ): Promise<ReviewComment> {
        const application = await Application.findByPk(applicationId);
        if (!application) {
            throw AppError.notFound("Application not found");
        }

        if (issueId !== null) {
            const issue = await ValidationIssue.findOne({
                where: { id: issueId, applicationId } as WhereOptions,
            });
            if (!issue) {
                throw AppError.badRequest("The referenced issue does not belong to this application");
            }
        }

        const comment = await ReviewComment.create({
            applicationId,
            reviewerId: reviewer.id,
            issueId,
            body,
            visibility,
            resolvedAt: null,
        });

        await auditService.record({
            actorId: reviewer.id,
            actorRole: reviewer.role,
            action: AuditAction.COMMENT_ADDED,
            entityType: "application",
            entityId: applicationId,
            after: { commentId: comment.id, visibility, issueId },
        });

        if (visibility === CommentVisibility.APPLICANT) {
            await notificationService.notify({
                userId: application.userId,
                type: NotificationType.REVIEW_COMMENT,
                title: "A reviewer commented on your application",
                body,
                entityType: "application",
                entityId: applicationId,
            });
        }

        return comment;
    }

    async listComments(
        applicationId: number,
        requester: AuthenticatedUser,
    ): Promise<ReviewComment[]> {
        const where: Record<string, unknown> = { applicationId };

        if (requester.role === UserRole.APPLICANT) {
            where.visibility = CommentVisibility.APPLICANT;
        }

        return ReviewComment.findAll({
            where: where as WhereOptions,
            include: [
                {
                    model: User,
                    as: "reviewer",
                    required: false,
                    attributes: ["id", "username"],
                },
            ],
            order: [["createdAt", "DESC"]],
        });
    }

    async resolveComment(
        applicationId: number,
        commentId: number,
        reviewer: AuthenticatedUser,
    ): Promise<ReviewComment> {
        const comment = await ReviewComment.findOne({
            where: { id: commentId, applicationId } as WhereOptions,
        });

        if (!comment) {
            throw AppError.notFound("Comment not found");
        }

        comment.resolvedAt = new Date();
        await comment.save();

        await auditService.record({
            actorId: reviewer.id,
            actorRole: reviewer.role,
            action: AuditAction.COMMENT_ADDED,
            entityType: "application",
            entityId: applicationId,
            after: { commentId: comment.id, resolved: true },
        });

        return comment;
    }

    async decide(
        applicationId: number,
        reviewer: AuthenticatedUser,
        input: DecisionInput,
    ): Promise<{ application: Application; review: Review }> {
        const application = await Application.findByPk(applicationId);
        if (!application) {
            throw AppError.notFound("Application not found");
        }

        if (!REVIEWABLE_STATUSES.includes(application.status)) {
            throw AppError.conflict(
                `An application in "${application.status}" cannot be reviewed`,
            );
        }

        if (application.status !== ApplicationStatus.UNDER_REVIEW) {
            await statusService.transition(
                application,
                ApplicationStatus.UNDER_REVIEW,
                reviewer,
                "Review started by reviewer",
            );
        }

        const targetStatus =
            input.decision === ReviewDecision.APPROVED
                ? ApplicationStatus.APPROVED
                : input.decision === ReviewDecision.REJECTED
                  ? ApplicationStatus.REJECTED
                  : ApplicationStatus.NEEDS_CORRECTION;

        await statusService.transition(
            application,
            targetStatus,
            reviewer,
            input.summary ?? `Decision: ${input.decision}`,
        );

        const review = await Review.create({
            applicationId,
            reviewerId: reviewer.id,
            decision: input.decision,
            summary: input.summary,
        });

        if (input.comment) {
            await ReviewComment.create({
                applicationId,
                reviewerId: reviewer.id,
                issueId: null,
                body: input.comment,
                visibility: input.commentVisibility,
                resolvedAt: null,
            });
        }

        await auditService.record({
            actorId: reviewer.id,
            actorRole: reviewer.role,
            action: AuditAction.REVIEW_RECORDED,
            entityType: "application",
            entityId: applicationId,
            before: { status: ApplicationStatus.UNDER_REVIEW },
            after: { decision: input.decision, summary: input.summary },
        });

        return { application, review };
    }

    async historyFor(applicationId: number): Promise<Review[]> {
        return Review.findAll({
            where: { applicationId } as WhereOptions,
            include: [
                { model: User, as: "reviewer", required: false, attributes: ["id", "username"] },
            ],
            order: [["createdAt", "DESC"]],
        });
    }
}

export const reviewService = new ReviewService();
