import { DocumentRuleType } from "../../common/documentruletype";
import { IssueSeverity } from "../../common/issueseverity";
import { parseEnumValue } from "../../common/validation/parseenum";
import { parseRecord } from "../../common/validation/parseobject";
import { parseOptionalPattern as parsePattern } from "../../common/validation/parsepattern";

export interface DocumentRuleInput {
    applicationTypeId: number | null;
    documentRequirementId: number | null;
    fieldKey: string;
    label: string;
    ruleType: DocumentRuleType;
    pattern: string | null;
    config: Record<string, unknown> | null;
    severity: IssueSeverity;
    message: string | null;
    isActive: boolean;
    sortOrder: number;
}

export type DocumentRuleUpdateInput = Partial<DocumentRuleInput>;

const KEY_PATTERN = /^[a-z][a-z0-9_]{1,79}$/;

const parseOptionalId = (value: unknown): number | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) return undefined;
    return value;
};

const parseRuleType = (value: unknown): DocumentRuleType | null => {
    return parseEnumValue(value, Object.values(DocumentRuleType));
};

const parseSeverity = (value: unknown): IssueSeverity | null => {
    return parseEnumValue(value, Object.values(IssueSeverity));
};

const parseConfig = (value: unknown): Record<string, unknown> | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    return parseRecord(value) ?? undefined;
};

export const parseDocumentRuleCreate = (body: unknown): DocumentRuleInput | null => {
    const data = parseRecord(body);
    const allowed = [
        "applicationTypeId",
        "documentRequirementId",
        "fieldKey",
        "label",
        "ruleType",
        "pattern",
        "config",
        "severity",
        "message",
        "isActive",
        "sortOrder",
    ];

    if (!data || Object.keys(data).some((key) => !allowed.includes(key))) return null;

    const applicationTypeId = parseOptionalId(data.applicationTypeId);
    const documentRequirementId = parseOptionalId(data.documentRequirementId);
    const fieldKey =
        typeof data.fieldKey === "string" && KEY_PATTERN.test(data.fieldKey.trim())
            ? data.fieldKey.trim()
            : null;
    const label =
        typeof data.label === "string" && data.label.trim() && data.label.trim().length <= 120
            ? data.label.trim()
            : null;
    const ruleType = parseRuleType(data.ruleType);
    const pattern = parsePattern(data.pattern, 300);
    const config = parseConfig(data.config);
    const severity = data.severity === undefined ? IssueSeverity.MEDIUM : parseSeverity(data.severity);
    const isActive = data.isActive === undefined ? true : data.isActive;
    const sortOrder = data.sortOrder === undefined ? 0 : data.sortOrder;
    const message =
        data.message === undefined || data.message === null || data.message === ""
            ? null
            : typeof data.message === "string" && data.message.length <= 500
              ? data.message
              : undefined;

    if (
        !fieldKey ||
        !label ||
        !ruleType ||
        pattern === undefined ||
        config === undefined ||
        !severity ||
        typeof isActive !== "boolean" ||
        typeof sortOrder !== "number" ||
        !Number.isInteger(sortOrder) ||
        sortOrder < 0 ||
        message === undefined ||
        applicationTypeId === undefined ||
        documentRequirementId === undefined
    ) {
        return null;
    }

    return {
        applicationTypeId: applicationTypeId ?? null,
        documentRequirementId: documentRequirementId ?? null,
        fieldKey,
        label,
        ruleType,
        pattern: pattern ?? null,
        config: config ?? null,
        severity,
        message,
        isActive,
        sortOrder,
    };
};

export const parseDocumentRuleUpdate = (body: unknown): DocumentRuleUpdateInput | null => {
    const data = parseRecord(body);
    const allowed = [
        "applicationTypeId",
        "documentRequirementId",
        "fieldKey",
        "label",
        "ruleType",
        "pattern",
        "config",
        "severity",
        "message",
        "isActive",
        "sortOrder",
    ];

    if (
        !data ||
        Object.keys(data).length === 0 ||
        Object.keys(data).some((key) => !allowed.includes(key))
    ) {
        return null;
    }

    const update: DocumentRuleUpdateInput = {};

    if (data.applicationTypeId !== undefined) {
        const value = parseOptionalId(data.applicationTypeId);
        if (value === undefined) return null;
        update.applicationTypeId = value;
    }

    if (data.documentRequirementId !== undefined) {
        const value = parseOptionalId(data.documentRequirementId);
        if (value === undefined) return null;
        update.documentRequirementId = value;
    }

    if (data.fieldKey !== undefined) {
        if (typeof data.fieldKey !== "string" || !KEY_PATTERN.test(data.fieldKey.trim())) return null;
        update.fieldKey = data.fieldKey.trim();
    }

    if (data.label !== undefined) {
        if (typeof data.label !== "string" || !data.label.trim() || data.label.trim().length > 120) {
            return null;
        }
        update.label = data.label.trim();
    }

    if (data.ruleType !== undefined) {
        const ruleType = parseRuleType(data.ruleType);
        if (!ruleType) return null;
        update.ruleType = ruleType;
    }

    if (data.pattern !== undefined) {
        const pattern = parsePattern(data.pattern, 300);
        if (pattern === undefined) return null;
        update.pattern = pattern;
    }

    if (data.config !== undefined) {
        const config = parseConfig(data.config);
        if (config === undefined) return null;
        update.config = config;
    }

    if (data.severity !== undefined) {
        const severity = parseSeverity(data.severity);
        if (!severity) return null;
        update.severity = severity;
    }

    if (data.message !== undefined) {
        if (data.message !== null && typeof data.message !== "string") return null;
        if (typeof data.message === "string" && data.message.length > 500) return null;
        update.message = typeof data.message === "string" ? data.message.trim() || null : null;
    }

    if (data.isActive !== undefined) {
        if (typeof data.isActive !== "boolean") return null;
        update.isActive = data.isActive;
    }

    if (data.sortOrder !== undefined) {
        if (typeof data.sortOrder !== "number" || !Number.isInteger(data.sortOrder) || data.sortOrder < 0) {
            return null;
        }
        update.sortOrder = data.sortOrder;
    }

    return update;
};
