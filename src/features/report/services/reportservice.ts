import { Op, fn, col, type Model, type ModelStatic, type WhereOptions } from "sequelize";
import { Application } from "../../application/models/Application";
import { Document } from "../../document/models/Document";
import { ValidationIssue } from "../../validation/models/ValidationIssue";
import { Review } from "../../review/models/Review";
import { ApplicationStatus } from "../../common/applicationstatus";
import { IssueStatus } from "../../common/issuestatus";

type GroupRow = Record<string, unknown> & { total: string };

export interface ReportSummary {
    range: { from: string; to: string };
    totals: {
        applications: number;
        documents: number;
        openIssues: number;
        awaitingReview: number;
        manualReviewFlags: number;
    };
    applicationsByStatus: Array<{ status: string; total: number }>;
    issuesBySeverity: Array<{ severity: string; total: number }>;
    issuesByType: Array<{ type: string; total: number }>;
    documentsByStatus: Array<{ status: string; total: number }>;
    averageReviewHours: number | null;
}

const groupCount = async <M extends Model>(
    model: ModelStatic<M>,
    attribute: string,
    where: WhereOptions,
): Promise<GroupRow[]> => {
    const rows = await model.findAll({
        attributes: [attribute, [fn("COUNT", col("id")), "total"]],
        where,
        group: [attribute],
        raw: true,
    });

    return rows as unknown as GroupRow[];
};

const toCount = (row: GroupRow): number => Number(row.total);

export class ReportService {
    async summary(from: Date, to: Date): Promise<ReportSummary> {
        const range: WhereOptions = { createdAt: { [Op.between]: [from, to] } };

        const [
            applicationRows,
            documentRows,
            severityRows,
            typeRows,
            applications,
            documents,
            openIssues,
            awaitingReview,
            manualReviewFlags,
        ] = await Promise.all([
            groupCount(Application, "status", range),
            groupCount(Document, "status", range),
            groupCount(ValidationIssue, "severity", {
                ...range,
                status: IssueStatus.OPEN,
            } as WhereOptions),
            groupCount(ValidationIssue, "type", {
                ...range,
                status: IssueStatus.OPEN,
            } as WhereOptions),
            Application.count({ where: range }),
            Document.count({ where: range }),
            ValidationIssue.count({ where: { ...range, status: IssueStatus.OPEN } as WhereOptions }),
            Application.count({
                where: {
                    ...range,
                    status: {
                        [Op.in]: [
                            ApplicationStatus.SUBMITTED,
                            ApplicationStatus.PROCESSING,
                            ApplicationStatus.UNDER_REVIEW,
                        ],
                    },
                } as WhereOptions,
            }),
            ValidationIssue.count({
                where: { ...range, needsManualReview: true } as WhereOptions,
            }),
        ]);

        const reviewedApplications = await Application.findAll({
            where: {
                status: { [Op.in]: [ApplicationStatus.APPROVED, ApplicationStatus.REJECTED] },
                submittedAt: { [Op.not]: null },
            } as WhereOptions,
            include: [{ model: Review, as: "reviews", required: false, attributes: ["createdAt"] }],
            limit: 500,
        });

        const durations: number[] = [];
        for (const application of reviewedApplications) {
            const submittedAt = application.submittedAt;
            if (!submittedAt) continue;

            const reviewTimes = (application.reviews ?? [])
                .map((review) => (review.createdAt ? review.createdAt.getTime() : 0))
                .filter((time) => time > 0)
                .sort((a, b) => a - b);

            const firstReview = reviewTimes[0];
            if (firstReview === undefined) continue;

            durations.push((firstReview - submittedAt.getTime()) / 3_600_000);
        }

        const averageReviewHours =
            durations.length > 0
                ? Number(
                      (
                          durations.reduce((sum, value) => sum + value, 0) / durations.length
                      ).toFixed(1),
                  )
                : null;

        return {
            range: { from: from.toISOString(), to: to.toISOString() },
            totals: { applications, documents, openIssues, awaitingReview, manualReviewFlags },
            applicationsByStatus: applicationRows.map((row) => ({
                status: String(row.status),
                total: toCount(row),
            })),
            documentsByStatus: documentRows.map((row) => ({
                status: String(row.status),
                total: toCount(row),
            })),
            issuesBySeverity: severityRows.map((row) => ({
                severity: String(row.severity),
                total: toCount(row),
            })),
            issuesByType: typeRows.map((row) => ({
                type: String(row.type),
                total: toCount(row),
            })),
            averageReviewHours,
        };
    }
}

export const reportService = new ReportService();
