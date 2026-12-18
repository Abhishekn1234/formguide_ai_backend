import { normalizeDateOnly } from "../../features/common/validation/dates";

export interface HarvestedField {
    fieldKey: string;
    fieldLabel: string;
    rawValue: string;
    normalizedValue: string;
    confidence: number;
    sourcePage: number | null;
    needsManualReview: boolean;
}

interface FieldDefinition {
    fieldKey: string;
    label: string;
    pattern: RegExp;
    normalize?: (value: string) => string | null;
}

const DATE_TOKEN = "([0-9]{2}[/.-][0-9]{2}[/.-][0-9]{4}|[0-9]{4}-[0-9]{2}-[0-9]{2})";

const definitions: FieldDefinition[] = [
    {
        fieldKey: "full_name",
        label: "Full name",
        pattern: /(?:full\s+name|name\s+of\s+(?:the\s+)?(?:applicant|holder)|holder\s+name|name)\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{2,79})/i,
    },
    {
        fieldKey: "date_of_birth",
        label: "Date of birth",
        pattern: new RegExp(`(?:date\\s+of\\s+birth|d\\.?o\\.?b\\.?|birth\\s+date)\\s*[:\\-]\\s*${DATE_TOKEN}`, "i"),
        normalize: (value) => normalizeDateOnly(value),
    },
    {
        fieldKey: "national_id",
        label: "National ID number",
        pattern: /(?:national\s+id|id\s+number|aadhaar|ssn|social\s+security)\s*[:\-]\s*([A-Z0-9][A-Z0-9\- ]{3,19})/i,
    },
    {
        fieldKey: "passport_number",
        label: "Passport number",
        pattern: /passport\s*(?:no\.?|number)?\s*[:\-]\s*([A-Z0-9]{5,15})/i,
    },
    {
        fieldKey: "address",
        label: "Address",
        pattern: /(?:residential\s+address|address|permanent\s+address)\s*[:\-]\s*(.{5,120})/i,
    },
    {
        fieldKey: "issue_date",
        label: "Issue date",
        pattern: new RegExp(`(?:issue\\s+date|date\\s+of\\s+issue|issued\\s+on)\\s*[:\\-]\\s*${DATE_TOKEN}`, "i"),
        normalize: (value) => normalizeDateOnly(value),
    },
    {
        fieldKey: "expiry_date",
        label: "Expiry date",
        pattern: new RegExp(`(?:expiry\\s+date|date\\s+of\\s+expiry|expires?|valid\\s+until)\\s*[:\\-]\\s*${DATE_TOKEN}`, "i"),
        normalize: (value) => normalizeDateOnly(value),
    },
    {
        fieldKey: "annual_income",
        label: "Annual income",
        pattern: /(?:annual\s+income|gross\s+(?:annual\s+)?(?:income|salary)|total\s+income|income)\s*[:\-]?\s*(?:rs\.?|inr|usd|\$|₹)?\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i,
        normalize: (value) => value.replace(/,/g, ""),
    },
];

const tidy = (value: string): string => value.replace(/\s+/g, " ").trim();

export const harvestFields = (text: string): HarvestedField[] => {
    const results: HarvestedField[] = [];

    for (const definition of definitions) {
        const match = definition.pattern.exec(text);
        const raw = match?.[1];
        if (!raw) continue;

        const value = tidy(raw);
        if (!value) continue;

        const normalized = definition.normalize ? definition.normalize(value) : value;
        if (definition.normalize && !normalized) continue;

        const labelAnchored = /[:\-]/.test(match[0].slice(0, 40));
        const confidence = labelAnchored ? 0.72 : 0.55;

        results.push({
            fieldKey: definition.fieldKey,
            fieldLabel: definition.label,
            rawValue: value,
            normalizedValue: normalized ?? value,
            confidence,
            sourcePage: null,
            needsManualReview: true,
        });
    }

    return results;
};
