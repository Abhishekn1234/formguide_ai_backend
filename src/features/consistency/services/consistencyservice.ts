import { IssueSeverity } from "../../common/issueseverity";
import { IssueType } from "../../common/issuetype";
import { normalizeDateOnly } from "../../common/validation/dates";
import type { IssueDraft } from "../../validation/dto/validation";

export interface SourceValue {
    fieldKey: string;
    label: string;
    documentId: number | null;
    extractedFieldId: number | null;
    value: string;
    confidence: number;
    confirmed: boolean;
}

interface ComparisonKey {
    fieldKey: string;
    declaredKeys: string[];
    type: IssueType;
    severity: IssueSeverity;
    title: string;
    normalize: (value: string) => string;
}

const comparisonKeys: ComparisonKey[] = [
    {
        fieldKey: "full_name",
        declaredKeys: ["full_name", "fullName", "name"],
        type: IssueType.NAME_MISMATCH,
        severity: IssueSeverity.MEDIUM,
        title: "Applicant name",
        normalize: (value) =>
            value
                .toLowerCase()
                .replace(/[^a-z\s]/g, " ")
                .split(/\s+/)
                .filter(Boolean)
                .sort()
                .join(" "),
    },
    {
        fieldKey: "date_of_birth",
        declaredKeys: ["date_of_birth", "dateOfBirth", "dob"],
        type: IssueType.DATE_MISMATCH,
        severity: IssueSeverity.HIGH,
        title: "Date of birth",
        normalize: (value) => normalizeDateOnly(value) ?? value.trim().toLowerCase(),
    },
    {
        fieldKey: "national_id",
        declaredKeys: ["national_id", "nationalId", "id_number"],
        type: IssueType.IDENTIFIER_MISMATCH,
        severity: IssueSeverity.HIGH,
        title: "National ID number",
        normalize: (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    },
    {
        fieldKey: "passport_number",
        declaredKeys: ["passport_number", "passportNumber"],
        type: IssueType.IDENTIFIER_MISMATCH,
        severity: IssueSeverity.HIGH,
        title: "Passport number",
        normalize: (value) => value.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    },
];

const declaredValueFor = (
    key: ComparisonKey,
    declared: Record<string, unknown>,
): string | null => {
    for (const candidate of key.declaredKeys) {
        const raw = declared[candidate];
        if (typeof raw === "string" && raw.trim()) return raw.trim();
        if (typeof raw === "number") return String(raw);
    }
    return null;
};

export const findConsistencyIssues = (
    values: SourceValue[],
    declared: Record<string, unknown>,
    maxIssues = 50,
): IssueDraft[] => {
    const drafts: IssueDraft[] = [];

    for (const key of comparisonKeys) {
        const matching = values.filter(
            (value) =>
                value.fieldKey === key.fieldKey &&
                value.documentId !== null &&
                value.value.trim() !== "",
        );

        const baseline = matching[0];
        if (!baseline) continue;

        const baselineNormalized = key.normalize(baseline.value);
        const seen = new Set<string>([baselineNormalized]);

        for (const candidate of matching.slice(1)) {
            const candidateNormalized = key.normalize(candidate.value);
            if (!candidateNormalized || seen.has(candidateNormalized)) continue;
            seen.add(candidateNormalized);

            drafts.push({
                type: key.type,
                severity: key.severity,
                code: `cross_document.${key.fieldKey}`,
                message: `${key.title} does not match across documents: "${baseline.value}" in ${baseline.label} but "${candidate.value}" in ${candidate.label}.`,
                documentId: candidate.documentId,
                extractedFieldId: candidate.extractedFieldId,
                documentRuleId: null,
                fieldKey: key.fieldKey,
                details: {
                    baseline: { label: baseline.label, value: baseline.value },
                    conflicting: { label: candidate.label, value: candidate.value },
                    comparison: "document_to_document",
                },
                confidence: Math.min(baseline.confidence, candidate.confidence),
                needsManualReview: !(baseline.confirmed && candidate.confirmed),
            });

            if (drafts.length >= maxIssues) return drafts;
        }

        const declaredValue = declaredValueFor(key, declared);
        if (!declaredValue) continue;

        const declaredNormalized = key.normalize(declaredValue);
        if (!declaredNormalized || seen.has(declaredNormalized)) continue;

        const reference = matching.find((source) => source.confirmed) ?? baseline;

        drafts.push({
            type: key.type,
            severity: key.severity,
            code: `declared.${key.fieldKey}`,
            message: `${key.title} declared as "${declaredValue}" does not match "${reference.value}" found in ${reference.label}.`,
            documentId: reference.documentId,
            extractedFieldId: reference.extractedFieldId,
            documentRuleId: null,
            fieldKey: key.fieldKey,
            details: {
                baseline: { label: "applicant declaration", value: declaredValue },
                conflicting: { label: reference.label, value: reference.value },
                comparison: "declared_vs_document",
            },
            confidence: reference.confidence,
            needsManualReview: !reference.confirmed,
        });

        if (drafts.length >= maxIssues) return drafts;
    }

    return drafts;
};
