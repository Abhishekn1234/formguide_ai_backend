export const parsePositiveId = (value: unknown): number | null => {
    if (typeof value === "number") {
        return Number.isSafeInteger(value) && value > 0 ? value : null;
    }

    if (typeof value !== "string") {
        return null;
    }

    const trimmed = value.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
        return null;
    }

    const id = Number(trimmed);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};
