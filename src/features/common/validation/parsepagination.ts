export interface Pagination {
    limit: number;
    offset: number;
}

const toInt = (value: unknown, fallback: number): number => {
    if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
    if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
    return fallback;
};

export const parsePagination = (
    query: Record<string, unknown>,
    maxLimit = 100,
): Pagination => {
    const limit = Math.min(Math.max(toInt(query.limit, 20), 1), maxLimit);
    const offset = Math.max(toInt(query.offset, 0), 0);
    return { limit, offset };
};

export const parseBooleanFlag = (value: unknown, fallback = false): boolean => {
    if (typeof value === "boolean") return value;
    if (typeof value !== "string") return fallback;
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes"].includes(normalized)) return true;
    if (["false", "0", "no"].includes(normalized)) return false;
    return fallback;
};
