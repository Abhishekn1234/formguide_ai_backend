import path from "node:path";

const read = (name: string): string | undefined => {
    const value = process.env[name]?.trim();
    return value ? value : undefined;
};

export const getEnv = (name: string): string => {
    const value = read(name);
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
};

export const getOptionalEnv = (name: string): string | undefined => read(name);

export const getIntegerEnv = (
    name: string,
    fallback: number,
    range: { min: number; max: number },
): number => {
    const raw = read(name);
    if (!raw) return fallback;

    const value = Number(raw);
    if (!Number.isInteger(value) || value < range.min || value > range.max) {
        throw new Error(
            `${name} must be an integer between ${range.min} and ${range.max}`,
        );
    }
    return value;
};

export const isProduction = (): boolean => process.env.NODE_ENV === "production";

export const isTest = (): boolean => process.env.NODE_ENV === "test";

export const uploadDirectory = (): string =>
    path.resolve(process.cwd(), getOptionalEnv("UPLOAD_DIR") ?? "uploads");

export const maxUploadBytes = (): number =>
    getIntegerEnv("MAX_UPLOAD_MB", 10, { min: 1, max: 100 }) * 1024 * 1024;
