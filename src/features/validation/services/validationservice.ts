import { Op, type WhereOptions } from "sequelize";
import { Application } from "../../application/models/Application";
import { ApplicationType } from "../../application-type/models/ApplicationType";
import { DocumentRequirement } from "../../document-config/models/DocumentRequirement";
import { DocumentRule } from "../../document-config/models/DocumentRule";
import { DocumentCategory } from "../../document-config/models/DocumentCategory";
import { Document } from "../../document/models/Document";
import { DocumentExtraction } from "../../document/models/DocumentExtraction";
import { ExtractedField } from "../../document/models/ExtractedField";
import { ValidationIssue } from "../models/ValidationIssue";
import { AiExplanation } from "../../ai/models/AiExplanation";
import { ApplicationStatus } from "../../common/applicationstatus";
import { ExtractionStatus } from "../../common/extractionstatus";
import { DocumentStatus } from "../../common/documentstatus";
import { DocumentRuleType } from "../../common/documentruletype";
import { IssueSeverity } from "../../common/issueseverity";
import { IssueStatus } from "../../common/issuestatus";
import { IssueType } from "../../common/issuetype";
import { AuditAction } from "../../common/auditaction";
import { NotificationType } from "../../common/notificationtype";
import { UserRole } from "../../common/userroles";
import { AppError } from "../../common/errors";
import { normalizeDateOnly } from "../../common/validation/dates";
import { auditService } from "../../audit/services/auditservice";
import { notificationService } from "../../notification/services/notificationservice";
import { findConsistencyIssues, type SourceValue } from "../../consistency/services/consistencyservice";
import { statusService } from "../../application/services/statusservice";
import type { IssueDraft, ValidationSummary } from "../dto/validation";
import type { AuthenticatedUser } from "../../auth/dto/user";

interface RuleEvaluationInput {
    rule: DocumentRule;
    extracted: ExtractedField | null;
    declared: Record<string, unknown>;
}

const isBlank = (value: unknown): boolean =>
    value === null || value === undefined || (typeof value === "string" && value.trim() === "");

const severityOrder: Record<string, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
};

const severityRank = (severity: string): number => severityOrder[severity] ?? 4;

export class ValidationService {
    private valueFor(
        rule: DocumentRule,
        fields: ExtractedField[],
        declared: Record<string, unknown>,
    ): { value: string | null; field: ExtractedField | null } {
        const candidates = fields.filter((field) => field.fieldKey === rule.fieldKey);
        const confirmed = candidates.find((field) => field.confirmedAt !== null);
        const best = confirmed ?? candidates[0] ?? null;

        if (best?.normalizedValue) {
            return { value: best.normalizedValue, field: best };
        }

        const declaredValue = declared[rule.fieldKey];
        if (typeof declaredValue === "string" && declaredValue.trim()) {
            return { value: declaredValue.trim(), field: null };
        }
        if (typeof declaredValue === "number") {
            return { value: String(declaredValue), field: null };
        }

        return { value: null, field: best };
    }

    private evaluateRule(input: RuleEvaluationInput): IssueDraft | null {
        const { rule } = input;
        const { value, field } = this.valueFor(rule, input.extracted ? [input.extracted] : [], input.declared);

        const resolved = value ?? null;
        const config = rule.config ?? {};
        const label = rule.label;

        const issue = (
            type: IssueType,
            code: string,
            message: string,
            severity: IssueSeverity = rule.severity,
            needsManualReview = false,
            confidence: number | null = field?.confidence ?? null,
        ): IssueDraft => ({
            type,
            severity,
            code,
            message,
            documentId: field?.documentId ?? null,
            extractedFieldId: field?.id ?? null,
            documentRuleId: rule.id,
            fieldKey: rule.fieldKey,
            details: { ruleType: rule.ruleType, config, value: resolved },
            confidence,
            needsManualReview: needsManualReview || (field !== null && field.confirmedAt === null),
        });

        if (rule.ruleType === DocumentRuleType.REQUIRED) {
            if (!resolved) {
                return issue(
                    IssueType.MISSING_FIELD,
                    `required.${rule.fieldKey}`,
                    rule.message ?? `${label} is missing.`,
                    rule.severity,
                    true,
                );
            }
            return null;
        }

        if (!resolved) {
            return null;
        }

        switch (rule.ruleType) {
            case DocumentRuleType.MIN_LENGTH: {
                const min = Number(config.min ?? 0);
                if (Number.isFinite(min) && resolved.length < min) {
                    return issue(
                        IssueType.INVALID_FORMAT,
                        `min_length.${rule.fieldKey}`,
                        rule.message ?? `${label} must be at least ${min} characters.`,
                    );
                }
                return null;
            }
            case DocumentRuleType.MAX_LENGTH: {
                const max = Number(config.max ?? Number.MAX_SAFE_INTEGER);
                if (Number.isFinite(max) && resolved.length > max) {
                    return issue(
                        IssueType.INVALID_FORMAT,
                        `max_length.${rule.fieldKey}`,
                        rule.message ?? `${label} must be at most ${max} characters.`,
                    );
                }
                return null;
            }
            case DocumentRuleType.PATTERN: {
                const pattern = rule.pattern ?? (typeof config.pattern === "string" ? config.pattern : null);
                if (!pattern) return null;
                try {
                    if (!new RegExp(pattern, "i").test(resolved)) {
                        return issue(
                            IssueType.INVALID_FORMAT,
                            `pattern.${rule.fieldKey}`,
                            rule.message ?? `${label} does not match the required format.`,
                        );
                    }
                } catch {
                    return null;
                }
                return null;
            }
            case DocumentRuleType.DATE_FORMAT: {
                if (!normalizeDateOnly(resolved) && !/^\d{4}(-\d{2}){0,2}$/.test(resolved)) {
                    return issue(
                        IssueType.INVALID_FORMAT,
                        `date_format.${rule.fieldKey}`,
                        rule.message ?? `${label} is not a valid date.`,
                    );
                }
                return null;
            }
            case DocumentRuleType.ONE_OF: {
                const allowed = Array.isArray(config.values)
                    ? config.values.filter((item): item is string => typeof item === "string")
                    : [];
                if (allowed.length > 0 && !allowed.includes(resolved)) {
                    return issue(
                        IssueType.INVALID_FORMAT,
                        `one_of.${rule.fieldKey}`,
                        rule.message ?? `${label} must be one of: ${allowed.join(", ")}.`,
                    );
                }
                return null;
            }
            case DocumentRuleType.RANGE: {
                const numeric = Number(resolved.replace(/[^0-9.-]/g, ""));
                const min = Number(config.min ?? Number.NEGATIVE_INFINITY);
                const max = Number(config.max ?? Number.POSITIVE_INFINITY);
                if (!Number.isFinite(numeric)) {
                    return issue(
                        IssueType.INVALID_FORMAT,
                        `range.${rule.fieldKey}`,
                        rule.message ?? `${label} must be a number.`,
                    );
                }
                if (numeric < min || numeric > max) {
                    return issue(
                        IssueType.INVALID_FORMAT,
                        `range.${rule.fieldKey}`,
                        rule.message ?? `${label} must be between ${min} and ${max}.`,
                    );
                }
                return null;
            }
            case DocumentRuleType.IDENTIFIER_FORMAT: {
                const pattern = rule.pattern ?? "^[A-Z0-9-]{4,20}$";
                if (!new RegExp(pattern, "i").test(resolved)) {
                    return issue(
                        IssueType.INVALID_FORMAT,
                        `identifier_format.${rule.fieldKey}`,
                        rule.message ?? `${label} is not a valid identifier.`,
                    );
                }
                return null;
            }
            default:
                return null;
        }
    }

    async run(
        applicationId: number,
        requester: AuthenticatedUser | null,
    ): Promise<ValidationSummary> {
        const application = await Application.findByPk(applicationId);
        if (!application) {
            throw AppError.notFound("Application not found");
        }

        const documents = await Document.findAll({
            where: { applicationId } as WhereOptions,
            include: [
                {
                    model: DocumentRequirement,
                    as: "requirement",
                    required: false,
                    include: [{ model: DocumentCategory, as: "category", required: false }],
                },
                { model: DocumentExtraction, as: "extraction", required: false },
                { model: ExtractedField, as: "fields", required: false },
            ],
        });

        const requirements = await DocumentRequirement.findAll({
            where: { applicationTypeId: application.applicationTypeId } as WhereOptions,
            include: [{ model: DocumentRule, as: "rules", required: false }],
        });

        const typeRules = await DocumentRule.findAll({
            where: {
                applicationTypeId: application.applicationTypeId,
                documentRequirementId: { [Op.is]: null },
                isActive: true,
            } as WhereOptions,
        });

        const declared = (application.data ?? {}) as Record<string, unknown>;
        const drafts: IssueDraft[] = [];

        for (const requirement of requirements) {
            if (!requirement.isRequired) continue;
            const uploaded = documents.filter(
                (document) => document.documentRequirementId === requirement.id,
            );
            if (uploaded.length === 0) {
                drafts.push({
                    type: IssueType.MISSING_FIELD,
                    severity: IssueSeverity.CRITICAL,
                    code: `required_document.${requirement.id}`,
                    message: `"${requirement.title}" has not been uploaded.`,
                    documentId: null,
                    extractedFieldId: null,
                    documentRuleId: null,
                    fieldKey: null,
                    details: { requirementId: requirement.id, title: requirement.title },
                    confidence: 1,
                    needsManualReview: false,
                });
            }
        }

        for (const document of documents) {
            const extraction = document.extraction;
            const unusable =
                document.status === DocumentStatus.FAILED ||
                extraction?.status === ExtractionStatus.FAILED ||
                extraction?.status === ExtractionStatus.MANUAL_ENTRY_REQUIRED;

            if (unusable) {
                drafts.push({
                    type: IssueType.UNREADABLE_DOCUMENT,
                    severity: IssueSeverity.HIGH,
                    code: `unreadable.${document.id}`,
                    message: `"${document.originalName}" could not be read automatically. ${
                        extraction?.errorMessage ?? "Enter the details manually."
                    }`,
                    documentId: document.id,
                    extractedFieldId: null,
                    documentRuleId: null,
                    fieldKey: null,
                    details: { status: extraction?.status ?? document.status },
                    confidence: 1,
                    needsManualReview: true,
                });
            }

            for (const field of document.fields ?? []) {
                if (field.confirmedAt === null && field.normalizedValue) {
                    drafts.push({
                        type: IssueType.UNCONFIRMED_EXTRACTION,
                        severity: IssueSeverity.MEDIUM,
                        code: `unconfirmed.${field.id}`,
                        message: `${field.fieldLabel} was read as "${field.normalizedValue}" and still needs confirmation.`,
                        documentId: document.id,
                        extractedFieldId: field.id,
                        documentRuleId: null,
                        fieldKey: field.fieldKey,
                        details: {
                            value: field.normalizedValue,
                            confidence: field.confidence,
                        },
                        confidence: field.confidence,
                        needsManualReview: true,
                    });
                }
            }
        }

        const rulesToEvaluate = [
            ...typeRules,
            ...requirements.flatMap((requirement) =>
                (requirement.rules ?? []).filter((rule) => rule.isActive),
            ),
        ];

        for (const rule of rulesToEvaluate) {
            const applicableDocuments = rule.documentRequirementId
                ? documents.filter(
                      (document) => document.documentRequirementId === rule.documentRequirementId,
                  )
                : documents;

            const fields = applicableDocuments.flatMap((document) => document.fields ?? []);
            const candidates = fields.filter(
                (field) => field.fieldKey === rule.fieldKey && field.normalizedValue,
            );
            const confirmed = candidates.find((field) => field.confirmedAt !== null);
            const best = confirmed ?? candidates[0] ?? null;

            const declaredValue = declared[rule.fieldKey];
            const extracted: ExtractedField | null = best;

            if (!extracted && (typeof declaredValue === "string" || typeof declaredValue === "number")) {
                const draft = this.evaluateRule({ rule, extracted: null, declared });
                if (draft) drafts.push(draft);
                continue;
            }

            const draft = this.evaluateRule({
                rule,
                extracted,
                declared: extracted ? {} : declared,
            });
            if (draft) drafts.push(draft);
        }

        const sourceValues: SourceValue[] = documents.flatMap((document) =>
            (document.fields ?? [])
                .filter((field) => field.normalizedValue)
                .map((field) => ({
                    fieldKey: field.fieldKey,
                    label: document.originalName,
                    documentId: document.id,
                    extractedFieldId: field.id,
                    value: field.normalizedValue ?? "",
                    confidence: field.confidence,
                    confirmed: field.confirmedAt !== null,
                })),
        );

        drafts.push(...findConsistencyIssues(sourceValues, declared));

        await ValidationIssue.destroy({
            where: { applicationId, status: IssueStatus.OPEN } as WhereOptions,
        });

        const unique = new Map<string, IssueDraft>();
        for (const draft of drafts) {
            const key = `${draft.type}|${draft.code}|${draft.documentId ?? 0}|${draft.fieldKey ?? ""}`;
            if (!unique.has(key)) unique.set(key, draft);
        }

        const toCreate = [...unique.values()];

        if (toCreate.length > 0) {
            await ValidationIssue.bulkCreate(
                toCreate.map((draft) => ({
                    applicationId,
                    documentId: draft.documentId,
                    extractedFieldId: draft.extractedFieldId,
                    documentRuleId: draft.documentRuleId,
                    checklistItemId: null,
                    fieldKey: draft.fieldKey,
                    type: draft.type,
                    severity: draft.severity,
                    code: draft.code,
                    message: draft.message,
                    details: draft.details,
                    confidence: draft.confidence,
                    needsManualReview: draft.needsManualReview,
                    status: IssueStatus.OPEN,
                    resolvedById: null,
                    resolvedAt: null,
                    resolutionNote: null,
                })),
            );
        }

        if (application.status === ApplicationStatus.SUBMITTED) {
            await statusService.transition(
                application,
                ApplicationStatus.PROCESSING,
                requester,
                "Automatic document checks started",
            );
        }

        await auditService.record({
            actorId: requester?.id ?? null,
            actorRole: requester?.role ?? null,
            action: AuditAction.VALIDATION_RUN,
            entityType: "application",
            entityId: applicationId,
            after: { issues: toCreate.length },
        });

        const summary: ValidationSummary = {
            applicationId,
            created: toCreate.length,
            openIssues: toCreate.length,
            critical: toCreate.filter((draft) => draft.severity === IssueSeverity.CRITICAL).length,
            high: toCreate.filter((draft) => draft.severity === IssueSeverity.HIGH).length,
            medium: toCreate.filter((draft) => draft.severity === IssueSeverity.MEDIUM).length,
            low: toCreate.filter((draft) => draft.severity === IssueSeverity.LOW).length,
            manualReviewCount: toCreate.filter((draft) => draft.needsManualReview).length,
        };

        if (toCreate.length > 0) {
            await notificationService.notify({
                userId: application.userId,
                type: NotificationType.ISSUES_DETECTED,
                title: `${toCreate.length} issue(s) found in your application`,
                body: `${summary.critical} critical, ${summary.high} high severity. Open the application to review them.`,
                entityType: "application",
                entityId: applicationId,
            });
        }

        return summary;
    }

    async listIssues(
        applicationId: number,
        options: { status: IssueStatus | null; includeResolved: boolean },
    ): Promise<ValidationIssue[]> {
        const where: Record<string, unknown> = { applicationId };
        if (options.status) {
            where.status = options.status;
        } else if (!options.includeResolved) {
            where.status = IssueStatus.OPEN;
        }

        const issues = await ValidationIssue.findAll({
            where: where as WhereOptions,
            include: [
                { model: AiExplanation, as: "explanation", required: false },
                { model: Document, as: "document", required: false, attributes: ["id", "originalName"] },
            ],
            order: [["createdAt", "ASC"]],
        });

        return issues.sort(
            (left, right) => severityRank(left.severity) - severityRank(right.severity),
        );
    }

    async resolveIssue(
        issueId: number,
        requester: AuthenticatedUser,
        status: IssueStatus,
        note: string | null,
    ): Promise<ValidationIssue> {
        const issue = await ValidationIssue.findByPk(issueId);
        if (!issue) {
            throw AppError.notFound("Issue not found");
        }

        const application = await Application.findByPk(issue.applicationId);
        if (!application) {
            throw AppError.notFound("Application not found");
        }

        if (requester.role === UserRole.APPLICANT && application.userId !== requester.id) {
            throw AppError.notFound("Issue not found");
        }

        if (requester.role === UserRole.APPLICANT && status === IssueStatus.WAIVED) {
            throw AppError.forbidden("Only reviewers can waive an issue");
        }

        issue.status = status;
        issue.resolvedById = requester.id;
        issue.resolvedAt = new Date();
        issue.resolutionNote = note;
        await issue.save();

        await auditService.record({
            actorId: requester.id,
            actorRole: requester.role,
            action: AuditAction.ISSUE_RESOLVED,
            entityType: "validation_issue",
            entityId: issue.id,
            before: { status: IssueStatus.OPEN },
            after: { status, note },
        });

        return issue;
    }
}

export const validationService = new ValidationService();
