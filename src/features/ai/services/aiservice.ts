import type { WhereOptions } from "sequelize";
import { AiExplanation } from "../models/AiExplanation";
import { ValidationIssue } from "../../validation/models/ValidationIssue";
import { Application } from "../../application/models/Application";
import { IssueType } from "../../common/issuetype";
import { IssueSeverity } from "../../common/issueseverity";
import { UserRole } from "../../common/userroles";
import { AppError } from "../../common/errors";
import { aiClient, parseJsonFromModel } from "../../../integrations/ai/client";
import type { AuthenticatedUser } from "../../auth/dto/user";

interface GeneratedExplanation {
    provider: string;
    model: string | null;
    explanation: string;
    suggestion: string | null;
    generated: boolean;
    confidence: number | null;
}

const PROMPT_VERSION = "v1";

const describeDetails = (details: Record<string, unknown> | null): string => {
    if (!details) return "";
    const parts: string[] = [];

    const baseline = details.baseline as { label?: string; value?: string } | undefined;
    const conflicting = details.conflicting as { label?: string; value?: string } | undefined;

    if (baseline?.value) parts.push(`Declared/first value: ${baseline.value} (${baseline.label ?? "source A"})`);
    if (conflicting?.value) parts.push(`Conflicting value: ${conflicting.value} (${conflicting.label ?? "source B"})`);
    if (typeof details.value === "string") parts.push(`Value: ${details.value}`);

    return parts.join("\n");
};

const SAFE_ISSUE_DESCRIPTIONS: Record<IssueType, string> = {
    [IssueType.MISSING_FIELD]: "A required field is missing.",
    [IssueType.INVALID_FORMAT]: "A field did not satisfy a configured format or value rule.",
    [IssueType.NAME_MISMATCH]: "The applicant name differs between sources.",
    [IssueType.DATE_MISMATCH]: "A date differs between sources.",
    [IssueType.IDENTIFIER_MISMATCH]: "An identifier differs between sources.",
    [IssueType.UNREADABLE_DOCUMENT]: "A document could not be read automatically.",
    [IssueType.UNCONFIRMED_EXTRACTION]: "An extracted field has not yet been confirmed by a person.",
};

export class AiService {
    private templateExplanation(issue: ValidationIssue): GeneratedExplanation {
        const field = (issue.fieldKey ?? "a required detail").replace(/_/g, " ");
        const detailText = describeDetails(issue.details).replace(/\n+/g, "; ");
        const detailSuffix = detailText ? ` ${detailText}` : "";

        const templates: Record<string, { explanation: string; suggestion: string }> = {
            [IssueType.MISSING_FIELD]: {
                explanation: `We could not find ${field} in the documents submitted for this application.${detailSuffix}`,
                suggestion: `Add the missing document or enter ${field} manually, then confirm the value so it can be re-checked.`,
            },
            [IssueType.INVALID_FORMAT]: {
                explanation: `The value recorded for ${field} is not in the format this application type expects.${detailSuffix}`,
                suggestion: `Check the spelling and formatting rules for ${field}, correct it, and run the checks again.`,
            },
            [IssueType.NAME_MISMATCH]: {
                explanation: `The applicant name is written differently across the submitted documents.${detailSuffix}`,
                suggestion: "Upload a corrected document or confirm which spelling is correct, keeping it identical on every document.",
            },
            [IssueType.DATE_MISMATCH]: {
                explanation: `A date differs between documents.${detailSuffix}`,
                suggestion: "Compare the dates on the original documents, correct the wrong one, and confirm the value.",
            },
            [IssueType.IDENTIFIER_MISMATCH]: {
                explanation: `An identity number differs between documents.${detailSuffix}`,
                suggestion: "Verify the number on the original document and re-upload the document that carries the wrong value.",
            },
            [IssueType.UNREADABLE_DOCUMENT]: {
                explanation: `This file could not be read automatically, so its contents were not checked.${detailSuffix}`,
                suggestion: "Upload a clearer scan or a PDF with selectable text, or enter the required fields manually.",
            },
            [IssueType.UNCONFIRMED_EXTRACTION]: {
                explanation: `A value was read from the document but has not been confirmed by a person yet.${detailSuffix}`,
                suggestion: "Open the document, compare the value with the original, and confirm or correct it.",
            },
        };

        const template = templates[issue.type] ?? {
            explanation: issue.message,
            suggestion: "Review the document and correct the reported value.",
        };

        return {
            provider: "template",
            model: null,
            explanation: template.explanation,
            suggestion: template.suggestion,
            generated: false,
            confidence: issue.confidence,
        };
    }

    private async generate(issue: ValidationIssue): Promise<GeneratedExplanation> {
        if (!aiClient.available) {
            return this.templateExplanation(issue);
        }

        const raw = await aiClient.complete({
            system:
                "You help applicants fix document problems in an application. Write directly, no preamble, no metaphors. Do not request, repeat, or invent personal values. Reply with JSON only, no code fence.",
            prompt: [
                `Issue type: ${issue.type}`,
                `Severity: ${issue.severity}`,
                SAFE_ISSUE_DESCRIPTIONS[issue.type],
                "",
                'Respond as {"explanation":"1-2 sentences explaining the issue without personal values","suggestion":"1 concrete action the applicant can take","confidence":0.0-1.0}',
            ]
                .filter(Boolean)
                .join("\n"),
            maxTokens: 300,
        });

        if (!raw) {
            return this.templateExplanation(issue);
        }

        const parsed = parseJsonFromModel<{
            explanation?: unknown;
            suggestion?: unknown;
            confidence?: unknown;
        }>(raw);

        if (!parsed || typeof parsed.explanation !== "string" || !parsed.explanation.trim()) {
            return this.templateExplanation(issue);
        }

        return {
            provider: aiClient.provider,
            model: aiClient.model,
            explanation: parsed.explanation.trim(),
            suggestion:
                typeof parsed.suggestion === "string" && parsed.suggestion.trim()
                    ? parsed.suggestion.trim()
                    : null,
            generated: true,
            confidence:
                typeof parsed.confidence === "number" && parsed.confidence >= 0 && parsed.confidence <= 1
                    ? parsed.confidence
                    : null,
        };
    }

    private async loadIssue(
        issueId: number,
        requester: AuthenticatedUser,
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

        return issue;
    }

    private async persist(
        issueId: number,
        generated: GeneratedExplanation,
    ): Promise<AiExplanation> {
        const values = {
            provider: generated.provider,
            model: generated.model,
            promptVersion: PROMPT_VERSION,
            explanation: generated.explanation,
            suggestion: generated.suggestion,
            generated: generated.generated,
            confidence: generated.confidence,
        };

        const existing = await AiExplanation.findOne({
            where: { issueId } as WhereOptions,
        });

        if (existing) {
            await existing.update(values);
            return existing;
        }

        return AiExplanation.create({ issueId, ...values });
    }

    async explainIssue(
        issueId: number,
        requester: AuthenticatedUser,
        forceRegenerate = false,
    ): Promise<AiExplanation> {
        const issue = await this.loadIssue(issueId, requester);

        if (!forceRegenerate) {
            const existing = await AiExplanation.findOne({ where: { issueId } as WhereOptions });
            if (existing) return existing;
        }

        return this.persist(issueId, await this.generate(issue));
    }

    async explainApplication(
        applicationId: number,
        requester: AuthenticatedUser,
        limit = 5,
    ): Promise<AiExplanation[]> {
        const openIssues = await ValidationIssue.findAll({
            where: {
                applicationId,
                status: "open",
            } as WhereOptions,
            order: [["severity", "ASC"]],
            limit,
        });

        const results: AiExplanation[] = [];
        for (const issue of openIssues) {
            const existing = await AiExplanation.findOne({
                where: { issueId: issue.id } as WhereOptions,
            });
            if (existing) {
                results.push(existing);
                continue;
            }
            results.push(await this.explainIssue(issue.id, requester));
        }
        return results;
    }

    async explainInBackground(applicationId: number, limit = 5): Promise<void> {
        if (!aiClient.available) return;

        try {
            const issues = await ValidationIssue.findAll({
                where: { applicationId, status: "open" } as WhereOptions,
                order: [
                    ["severity", "ASC"],
                    ["createdAt", "ASC"],
                ],
                limit,
            });

            for (const issue of issues) {
                const existing = await AiExplanation.findOne({
                    where: { issueId: issue.id } as WhereOptions,
                });
                if (existing) continue;

                await this.persist(issue.id, await this.generate(issue));
            }
        } catch (error) {
            console.warn(
                "Background explanation generation failed:",
                error instanceof Error ? error.message : error,
            );
        }
    }

    async listForApplication(applicationId: number): Promise<AiExplanation[]> {
        const issues = await ValidationIssue.findAll({
            where: { applicationId } as WhereOptions,
            attributes: ["id"],
        });

        if (issues.length === 0) return [];

        return AiExplanation.findAll({
            where: { issueId: issues.map((issue) => issue.id) } as WhereOptions,
            order: [["createdAt", "DESC"]],
        });
    }
}

export const aiService = new AiService();
