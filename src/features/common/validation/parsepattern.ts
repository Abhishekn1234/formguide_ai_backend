export const parseOptionalPattern = (
    value: unknown,
    maxLength: number,
): string | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null || value === "") return null;
    if (typeof value !== "string" || value.length > maxLength) return undefined;

    try {
        new RegExp(value, "i");
    } catch {
        return undefined;
    }

    return value;
};
