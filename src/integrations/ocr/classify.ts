import { aiClient, parseJsonFromModel } from "../ai/client";

export interface ClassificationResult {
    category: string;
    confidence: number;
    source: "ai" | "heuristic";
}

export const DOCUMENT_CATEGORIES = [
    "identity",
    "income",
    "address",
    "education",
    "employment",
    "medical",
    "legal",
    "other",
] as const;

const keywordSets: Array<{ category: string; keywords: string[] }> = [
    {
        category: "identity",
        keywords: [
            "passport",
            "national id",
            "aadhaar",
            "driving licence",
            "driving license",
            "date of birth",
            "place of birth",
            "identity",
        ],
    },
    {
        category: "income",
        keywords: ["salary", "payslip", "pay slip", "income", "tax return", "form 16", "wages", "gross earnings"],
    },
    {
        category: "address",
        keywords: ["electricity bill", "utility", "residential address", "rent agreement", "lease", "proof of address"],
    },
    {
        category: "education",
        keywords: ["degree", "transcript", "marksheet", "mark sheet", "university", "graduation", "certificate of completion"],
    },
    {
        category: "employment",
        keywords: ["offer letter", "appointment letter", "employment", "designation", "employer", "experience letter"],
    },
    { category: "medical", keywords: ["medical", "prescription", "diagnosis", "hospital", "health report"] },
    { category: "legal", keywords: ["affidavit", "notarised", "notarized", "court", "power of attorney"] },
];

const heuristicClassify = (text: string): ClassificationResult => {
    const haystack = text.toLowerCase();

    let best: { category: string; hits: number } = { category: "other", hits: 0 };
    for (const set of keywordSets) {
        const hits = set.keywords.filter((keyword) => haystack.includes(keyword)).length;
        if (hits > best.hits) {
            best = { category: set.category, hits };
        }
    }

    if (best.hits === 0) {
        return { category: "other", confidence: 0.2, source: "heuristic" };
    }

    return {
        category: best.category,
        confidence: Math.min(0.4 + best.hits * 0.15, 0.85),
        source: "heuristic",
    };
};

const classificationSignals = (text: string): string[] => {
    const haystack = text.toLowerCase();
    return keywordSets.flatMap(({ category, keywords }) =>
        keywords
            .filter((keyword) => haystack.includes(keyword))
            .map((keyword) => `${category}: ${keyword}`),
    );
};

export const classifyDocument = async (
    text: string,
    hints: { requirementTitle: string; categorySlug: string | null },
): Promise<ClassificationResult> => {
    const fallback = heuristicClassify(`${hints.requirementTitle}\n${text}`);

    if (!aiClient.available) {
        return fallback;
    }

    const signals = classificationSignals(text);
    const configuredCategory = DOCUMENT_CATEGORIES.find(
        (category) => category === hints.categorySlug?.toLowerCase(),
    );
    if (signals.length === 0 && !configuredCategory) {
        return fallback;
    }

    const raw = await aiClient.complete({
        system:
            "You classify application supporting documents. Reply with JSON only, no prose, no code fence.",
        prompt: [
            `Allowed categories: ${DOCUMENT_CATEGORIES.join(", ")}.`,
            `Configured category: ${configuredCategory ?? "unknown"}`,
            `Recognized document-type clues: ${signals.join(", ") || "none"}`,
            "",
            'Respond as {"category":"<one of the allowed categories>","confidence":0.0-1.0}',
        ]
            .filter(Boolean)
            .join("\n"),
        maxTokens: 80,
    });

    const parsed = parseJsonFromModel<{ category?: unknown; confidence?: unknown }>(raw);
    const category = typeof parsed?.category === "string" ? parsed.category.toLowerCase() : null;
    const confidence =
        typeof parsed?.confidence === "number" && parsed.confidence >= 0 && parsed.confidence <= 1
            ? parsed.confidence
            : 0.6;

    if (!category || !DOCUMENT_CATEGORIES.includes(category as (typeof DOCUMENT_CATEGORIES)[number])) {
        return fallback;
    }

    return { category, confidence, source: "ai" };
};
