
import { ApplicantProfileInput } from "../dto/applicantprofile";

const optionalFields = [
    "phoneNumber",
    "addressLine1",
    "addressLine2",
    "city",
    "state",
    "postalCode",
    "country",
] as const;

const allowedFields = new Set<string>([
    "firstName",
    "lastName",
    "dateOfBirth",
    ...optionalFields,
]);

export const parseProfile = (
    body: unknown
): ApplicantProfileInput | null => {

    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    const data = body as Record<string, unknown>;

   
    if (Object.keys(data).some((key) => !allowedFields.has(key))) {
        return null;
    }


    if (
        typeof data.firstName !== "string" ||
        !data.firstName.trim() ||
        data.firstName.trim().length > 100
    ) {
        return null;
    }


    if (
        typeof data.lastName !== "string" ||
        !data.lastName.trim() ||
        data.lastName.trim().length > 100
    ) {
        return null;
    }

  
    let dateOfBirth: string | null = null;

    if (
        data.dateOfBirth !== undefined &&
        data.dateOfBirth !== null &&
        data.dateOfBirth !== ""
    ) {
        if (
            typeof data.dateOfBirth !== "string" ||
            !/^\d{2}-\d{2}-\d{4}$/.test(data.dateOfBirth)
        ) {
            return null;
        }

        const day = Number(data.dateOfBirth.slice(0, 2));
        const month = Number(data.dateOfBirth.slice(3, 5));
        const year = Number(data.dateOfBirth.slice(6, 10));

        const parsedDate = new Date(
            Date.UTC(year, month - 1, day)
        );

        const isValidDate =
            parsedDate.getUTCFullYear() === year &&
            parsedDate.getUTCMonth() === month - 1 &&
            parsedDate.getUTCDate() === day &&
            parsedDate <= new Date();

        if (!isValidDate) {
            return null;
        }

        
        dateOfBirth = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    const parsed: ApplicantProfileInput = {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        dateOfBirth,
        phoneNumber: null,
        addressLine1: null,
        addressLine2: null,
        city: null,
        state: null,
        postalCode: null,
        country: null,
    };


    for (const field of optionalFields) {
        const value = data[field];

        if (value === undefined || value === null || value === "") {
            continue;
        }

        if (typeof value !== "string" || value.trim().length > 255) {
            return null;
        }

        parsed[field] = value.trim();
    }

    return parsed;
};

