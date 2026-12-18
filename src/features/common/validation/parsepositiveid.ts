export const parsePositiveId = (value: unknown): number | null => {
    if (typeof value !== "string") {
        return null;
    }

    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};
