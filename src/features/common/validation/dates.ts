export const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const FLEXIBLE_DATE_PATTERN = /^\d{2}-\d{2}-\d{4}$/;

export const normalizeDateOnly = (value: string): string | null => {
    const trimmed = value.trim();
    let year: number;
    let month: number;
    let day: number;

    if (DATE_ONLY_PATTERN.test(trimmed)) {
        year = Number(trimmed.slice(0, 4));
        month = Number(trimmed.slice(5, 7));
        day = Number(trimmed.slice(8, 10));
    } else if (FLEXIBLE_DATE_PATTERN.test(trimmed)) {
        day = Number(trimmed.slice(0, 2));
        month = Number(trimmed.slice(3, 5));
        year = Number(trimmed.slice(6, 10));
    } else {
        return null;
    }

    if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900) {
        return null;
    }

    const date = new Date(Date.UTC(year, month - 1, day));
    const isReal =
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;

    if (!isReal) return null;

    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

export const isFutureDate = (isoDate: string): boolean => {
    const today = new Date();
    const todayIso = `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, "0")}-${String(today.getUTCDate()).padStart(2, "0")}`;
    return isoDate > todayIso;
};

export const daysBetween = (a: string, b: string): number => {
    const first = Date.parse(`${a}T00:00:00Z`);
    const second = Date.parse(`${b}T00:00:00Z`);
    if (Number.isNaN(first) || Number.isNaN(second)) return Number.POSITIVE_INFINITY;
    return Math.abs(Math.round((first - second) / 86_400_000));
};
