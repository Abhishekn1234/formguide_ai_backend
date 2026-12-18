import { Op, type WhereOptions } from "sequelize";
import {
    ApplicationStatus,
    EDITABLE_APPLICATION_STATUSES,
} from "../../common/applicationstatus";
import { Application } from "../models/Application";
import { ApplicantProfile } from "../../applicant-profile/models/ApplicantProfile";
import { ApplicationType } from "../../application-type/models/ApplicationType";
import { Document } from "../../document/models/Document";
import { ExtractedField } from "../../document/models/ExtractedField";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";
import { ValidationIssue } from "../../validation/models/ValidationIssue";
import { AiExplanation } from "../../ai/models/AiExplanation";
import { ReviewComment } from "../../review/models/ReviewComment";
import { User } from "../../auth/models/User";
import { UserRole } from "../../common/userroles";
import { AppError } from "../../common/errors";
import { NotificationType } from "../../common/notificationtype";
import { notificationService } from "../../notification/services/notificationservice";
import { statusService } from "./statusservice";
import type { ApplicationData, ApplicationUpdateInput } from "../dto/application";
import type { AuthenticatedUser } from "../../auth/dto/user";

export type UpdateResult = Application | "not_found" | "not_editable";
export type SubmitResult =
    | Application
    | "not_found"
    | "not_editable"
    | "profile_required"
    | "documents_required";

const detailIncludes = [
    { model: ApplicationType, as: "applicationType", required: false },
    {
        model: Document,
        as: "documents",
        required: false,
        include: [
            { model: ExtractedField, as: "fields", required: false },
            { model: DocumentRequirement, as: "requirement", required: false },
        ],
    },
    {
        model: ValidationIssue,
        as: "issues",
        required: false,
        include: [{ model: AiExplanation, as: "explanation", required: false }],
    },
    {
        model: ReviewComment,
        as: "comments",
        required: false,
        include: [{ model: User, as: "reviewer", required: false, attributes: ["id", "username"] }],
    },
];

const applicantDetailIncludes = [
    { model: ApplicationType, as: "applicationType", required: false },
    {
        model: Document,
        as: "documents",
        required: false,
        include: [
            { model: ExtractedField, as: "fields", required: false },
            { model: DocumentRequirement, as: "requirement", required: false },
        ],
    },
    {
        model: ValidationIssue,
        as: "issues",
        required: false,
        include: [{ model: AiExplanation, as: "explanation", required: false }],
    },
];

export interface StaffApplicationFilter {
    status: ApplicationStatus | null;
    applicationTypeId: number | null;
}

export class ApplicationService {
    async listForUser(userId: number): Promise<Application[]> {
        return Application.findAll({
            where: { userId } as WhereOptions,
            include: [{ model: ApplicationType, as: "applicationType" }],
            order: [["createdAt", "DESC"]],
        });
    }

    async getForUser(userId: number, applicationId: number): Promise<Application | null> {
        return Application.findOne({
            where: { id: applicationId, userId } as WhereOptions,
            include: [{ model: ApplicationType, as: "applicationType" }],
        });
    }

    async findAccessible(
        applicationId: number,
        requester: AuthenticatedUser,
    ): Promise<Application> {
        const application = await Application.findByPk(applicationId);
        if (!application) {
            throw AppError.notFound("Application not found");
        }

        if (requester.role === UserRole.APPLICANT && application.userId !== requester.id) {
            throw AppError.notFound("Application not found");
        }

        return application;
    }

    async getDetail(
        applicationId: number,
        requester: AuthenticatedUser,
    ): Promise<Application> {
        await this.findAccessible(applicationId, requester);

        const isStaff = requester.role !== UserRole.APPLICANT;
        const includes = isStaff
            ? [
                  ...detailIncludes,
                  {
                      model: User,
                      as: "applicant",
                      required: false,
                      attributes: ["id", "username", "email"],
                  },
              ]
            : applicantDetailIncludes;

        const application = await Application.findByPk(applicationId, {
            include: includes,
        });

        if (!application) {
            throw AppError.notFound("Application not found");
        }

        const comments = application.comments ?? [];
        if (!isStaff) {
            const visible = comments.filter((comment) => comment.visibility !== "internal");
            application.comments = visible;
        }

        return application;
    }

    async historyFor(applicationId: number) {
        return statusService.historyFor(applicationId);
    }

    async create(
        userId: number,
        applicationTypeId: number,
        data: ApplicationData,
    ): Promise<Application | null> {
        const applicationType = await ApplicationType.findOne({
            where: { id: applicationTypeId, isActive: true } as WhereOptions,
        });
        if (!applicationType) return null;

        return Application.create({
            userId,
            applicationTypeId,
            data,
            status: ApplicationStatus.DRAFT,
            submittedAt: null,
        });
    }

    async updateDraft(
        userId: number,
        applicationId: number,
        input: ApplicationUpdateInput,
    ): Promise<UpdateResult> {
        const [updatedCount] = await Application.update(
            { data: input.data },
            {
                where: {
                    id: applicationId,
                    userId,
                    status: { [Op.in]: EDITABLE_APPLICATION_STATUSES },
                } as WhereOptions,
            },
        );

        if (updatedCount === 0) {
            const existing = await Application.findOne({
                where: { id: applicationId, userId } as WhereOptions,
            });
            return existing ? "not_editable" : "not_found";
        }

        const updated = await this.getForUser(userId, applicationId);
        return updated ?? "not_found";
    }

    async submit(requester: AuthenticatedUser, applicationId: number): Promise<SubmitResult> {
        const existing = await Application.findOne({
            where: { id: applicationId, userId: requester.id } as WhereOptions,
        });
        if (!existing) return "not_found";

        if (!EDITABLE_APPLICATION_STATUSES.includes(existing.status)) return "not_editable";

        const profile = await ApplicantProfile.findOne({
            where: { userId: requester.id } as WhereOptions,
        });
        if (!profile) return "profile_required";

        const documentCount = await Document.count({
            where: { applicationId } as WhereOptions,
        });
        if (documentCount === 0) return "documents_required";

        await statusService.transition(
            existing,
            ApplicationStatus.SUBMITTED,
            requester,
            existing.status === ApplicationStatus.NEEDS_CORRECTION
                ? "Applicant resubmitted after corrections"
                : "Application submitted by applicant",
        );

        await Application.update(
            { submittedAt: new Date() },
            { where: { id: applicationId } as WhereOptions },
        );

        await notificationService.notifyRole({
            role: UserRole.REVIEWER,
            type: NotificationType.APPLICATION_SUBMITTED,
            title: "New application submitted",
            body: `Application #${applicationId} is waiting for review.`,
            entityType: "application",
            entityId: applicationId,
        });

        return (await this.getForUser(requester.id, applicationId)) ?? "not_found";
    }

    async listForStaff(
        filter: StaffApplicationFilter,
        page: { limit: number; offset: number },
    ): Promise<{ rows: Application[]; count: number }> {
        const where: Record<string, unknown> = {};

        if (filter.status) where.status = filter.status;
        if (filter.applicationTypeId) where.applicationTypeId = filter.applicationTypeId;

        return Application.findAndCountAll({
            where: where as WhereOptions,
            include: [
                { model: ApplicationType, as: "applicationType", required: false },
                {
                    model: User,
                    as: "applicant",
                    required: false,
                    attributes: ["id", "username", "email"],
                },
            ],
            order: [["createdAt", "DESC"]],
            limit: page.limit,
            offset: page.offset,
            distinct: true,
        });
    }
}

export const applicationService = new ApplicationService();
