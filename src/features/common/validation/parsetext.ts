export const parseTrimmedText = (value: unknown, maxLength: number): string | null => {
    if (typeof value !== "string") return null;

    const text = value.trim();
    return text.length > 0 && text.length <= maxLength ? text : null;
};
