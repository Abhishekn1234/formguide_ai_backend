export interface ApplicantProfileAttributes {
    id: number;
    userId: number;
    firstName: string | null;
    lastName: string | null;
    dateOfBirth: string | null;
    phoneNumber: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    state: string | null;
    postalCode: string | null;
    country: string | null;
}

export type ApplicantProfileInput = Omit<ApplicantProfileAttributes, "id" | "userId">;
