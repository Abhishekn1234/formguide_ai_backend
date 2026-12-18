import { ApplicationStatus } from "../../common/applicationstatus";
import { Application } from "../models/Application";
import { ApplicantProfile } from "../../applicant-profile/models/ApplicantProfile";
import { ApplicationType } from "../../application-type/models/ApplicationType";
import type { ApplicationData, ApplicationUpdateInput } from "../dto/application";

type UpdateResult = Application | "not_found" | "not_editable";
type SubmitResult = Application | "not_found" | "not_editable" | "profile_required";

export class ApplicationService {
    async listForUser(userId: number): Promise<Application[]> {
        return Application.findAll({
            where: { userId },
            include: [{ model: ApplicationType, as: "applicationType" }],
            order: [["createdAt", "DESC"]],
        });
    }

    async getForUser(userId: number, applicationId: number): Promise<Application | null> {
        return Application.findOne({
            where: { id: applicationId, userId },
            include: [{ model: ApplicationType, as: "applicationType" }],
        });
    }

    async create(
        userId: number,
        applicationTypeId: number,
        data: ApplicationData,
    ): Promise<Application | null> {
        const applicationType = await ApplicationType.findOne({
            where: { id: applicationTypeId, isActive: true },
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
                    status: ApplicationStatus.DRAFT,
                },
            },
        );

        if (updatedCount === 0) {
            const existing = await Application.findOne({ where: { id: applicationId, userId } });
            return existing ? "not_editable" : "not_found";
        }

        const updated = await this.getForUser(userId, applicationId);
        return updated ?? "not_found";
    }

    async submit(userId: number, applicationId: number): Promise<SubmitResult> {
        const existing = await Application.findOne({ where: { id: applicationId, userId } });
        if (!existing) return "not_found";
        if (existing.status !== ApplicationStatus.DRAFT) return "not_editable";

        const profile = await ApplicantProfile.findOne({ where: { userId } });
        if (!profile) return "profile_required";

        const [updatedCount] = await Application.update(
            {
                status: ApplicationStatus.SUBMITTED,
                submittedAt: new Date(),
            },
            {
                where: {
                    id: applicationId,
                    userId,
                    status: ApplicationStatus.DRAFT,
                },
            },
        );

        if (updatedCount === 0) {
            const current = await Application.findOne({ where: { id: applicationId, userId } });
            return current ? "not_editable" : "not_found";
        }

        const submitted = await this.getForUser(userId, applicationId);
        return submitted ?? "not_found";
    }
}
