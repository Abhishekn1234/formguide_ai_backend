import type { IssueSeverity } from "../../common/issueseverity";
import type { IssueType } from "../../common/issuetype";

export interface IssueDraft {
    type: IssueType;
    severity: IssueSeverity;
    code: string;
    message: string;
    documentId: number | null;
    extractedFieldId: number | null;
    documentRuleId: number | null;
    fieldKey: string | null;
    details: Record<string, unknown> | null;
    confidence: number | null;
    needsManualReview: boolean;
}

export interface ValidationSummary {
    applicationId: number;
    created: number;
    openIssues: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    manualReviewCount: number;
}

export interface ResolveIssueRequestDto {
    status?: unknown;
    note?: unknown;
}
