import type { ApplicantProfileInput } from "../dto/applicantprofile";
import { isFutureDate, normalizeDateOnly } from "../../common/validation/dates";
import { parseRecord } from "../../common/validation/parseobject";

type ProfilePatch = Partial<ApplicantProfileInput>;

const textLimits = {
    phoneNumber: 30,
    addressLine1: 255,
    addressLine2: 255,
    city: 100,
    state: 100,
    postalCode: 30,
    country: 100,
} as const;

const textFields = Object.keys(textLimits) as Array<keyof typeof textLimits>;

const allowedFields = new Set<string>([
    "firstName",
    "lastName",
    "dateOfBirth",
    ...textFields,
]);

export const parseProfile = (body: unknown): ProfilePatch | null => {
    const data = parseRecord(body);
    if (!data) return null;
    const keys = Object.keys(data);

    if (keys.length === 0 || keys.some((key) => !allowedFields.has(key))) {
        return null;
    }

    const patch: ProfilePatch = {};

    for (const field of ["firstName", "lastName"] as const) {
        if (!(field in data)) continue;

        const value = data[field];
        if (typeof value !== "string") return null;

        const trimmed = value.trim();
        if (!trimmed || trimmed.length > 100) return null;

        patch[field] = trimmed;
    }

    if ("dateOfBirth" in data) {
        const value = data.dateOfBirth;
        if (value === null || value === "") {
            patch.dateOfBirth = null;
        } else if (typeof value !== "string") {
            return null;
        } else {
            const iso = normalizeDateOnly(value);
            if (!iso || isFutureDate(iso)) return null;
            patch.dateOfBirth = iso;
        }
    }

    for (const field of textFields) {
        if (!(field in data)) continue;

        const value = data[field];
        if (value === null || value === "") {
            patch[field] = null;
            continue;
        }
        if (typeof value !== "string") return null;

        const trimmed = value.trim();
        if (trimmed.length > textLimits[field]) return null;

        patch[field] = trimmed || null;
    }

    return patch;
};
