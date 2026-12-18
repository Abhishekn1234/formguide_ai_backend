import type { WhereOptions } from "sequelize";
import { Application } from "../models/Application";
import { ApplicationStatusHistory } from "../models/ApplicationStatusHistory";
import { ApplicationStatus } from "../../common/applicationstatus";
import { AppError } from "../../common/errors";
import { AuditAction } from "../../common/auditaction";
import { NotificationType } from "../../common/notificationtype";
import { auditService } from "../../audit/services/auditservice";
import { notificationService } from "../../notification/services/notificationservice";
import type { AuthenticatedUser } from "../../auth/dto/user";

const allowedTransitions: Record<ApplicationStatus, ApplicationStatus[]> = {
    [ApplicationStatus.DRAFT]: [ApplicationStatus.SUBMITTED],
    [ApplicationStatus.SUBMITTED]: [
        ApplicationStatus.PROCESSING,
        ApplicationStatus.UNDER_REVIEW,
        ApplicationStatus.NEEDS_CORRECTION,
        ApplicationStatus.REJECTED,
    ],
    [ApplicationStatus.PROCESSING]: [
        ApplicationStatus.UNDER_REVIEW,
        ApplicationStatus.NEEDS_CORRECTION,
        ApplicationStatus.REJECTED,
    ],
    [ApplicationStatus.UNDER_REVIEW]: [
        ApplicationStatus.APPROVED,
        ApplicationStatus.REJECTED,
        ApplicationStatus.NEEDS_CORRECTION,
    ],
    [ApplicationStatus.NEEDS_CORRECTION]: [
        ApplicationStatus.SUBMITTED,
        ApplicationStatus.REJECTED,
    ],
    [ApplicationStatus.APPROVED]: [],
    [ApplicationStatus.REJECTED]: [],
};

const statusLabels: Record<ApplicationStatus, string> = {
    [ApplicationStatus.DRAFT]: "Draft",
    [ApplicationStatus.SUBMITTED]: "Submitted",
    [ApplicationStatus.PROCESSING]: "Processing",
    [ApplicationStatus.UNDER_REVIEW]: "Under review",
    [ApplicationStatus.NEEDS_CORRECTION]: "Needs correction",
    [ApplicationStatus.APPROVED]: "Approved",
    [ApplicationStatus.REJECTED]: "Rejected",
};

export class StatusService {
    canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
        return allowedTransitions[from].includes(to);
    }

    allowedFor(status: ApplicationStatus): ApplicationStatus[] {
        return allowedTransitions[status];
    }

    async transition(
        application: Application,
        toStatus: ApplicationStatus,
        actor: AuthenticatedUser | null,
        reason: string | null,
    ): Promise<Application> {
        const fromStatus = application.status;

        if (fromStatus === toStatus) {
            return application;
        }

        if (!this.canTransition(fromStatus, toStatus)) {
            throw AppError.conflict(
                `An application in "${statusLabels[fromStatus]}" cannot move to "${statusLabels[toStatus]}". Allowed: ${
                    allowedTransitions[fromStatus].map((status) => statusLabels[status]).join(", ") || "none"
                }`,
            );
        }

        application.status = toStatus;
        await application.save();

        await ApplicationStatusHistory.create({
            applicationId: application.id,
            fromStatus,
            toStatus,
            actorId: actor?.id ?? null,
            reason,
        });

        await auditService.record({
            actorId: actor?.id ?? null,
            actorRole: actor?.role ?? null,
            action: AuditAction.APPLICATION_STATUS_CHANGED,
            entityType: "application",
            entityId: application.id,
            before: { status: fromStatus },
            after: { status: toStatus, reason },
        });

        await notificationService.notify({
            userId: application.userId,
            type: NotificationType.APPLICATION_STATUS_CHANGED,
            title: `Application moved to ${statusLabels[toStatus]}`,
            body: reason
                ? `Your application is now ${statusLabels[toStatus]}. ${reason}`
                : `Your application is now ${statusLabels[toStatus]}.`,
            entityType: "application",
            entityId: application.id,
        });

        return application;
    }

    async historyFor(applicationId: number): Promise<ApplicationStatusHistory[]> {
        return ApplicationStatusHistory.findAll({
            where: { applicationId } as WhereOptions,
            order: [["createdAt", "ASC"]],
        });
    }
}

export const statusService = new StatusService();
