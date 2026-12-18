import type { UserLogin } from "../dto/userlogin";
import type { UserRegister } from "../dto/userregister";
import {
    validateEmail,
    validatePassword,
    validatePasswordConfirmation,
} from "./emailvalidation";

export const parseLoginInput = (body: unknown): UserLogin | null => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    const data = body as Record<string, unknown>;
    if (typeof data.email !== "string" || typeof data.password !== "string") {
        return null;
    }

    return { email: data.email, password: data.password };
};

export const parseRegisterInput = (body: unknown): UserRegister | null => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    const data = body as Record<string, unknown>;
    const username = typeof data.username === "string" ? data.username.trim() : "";
    const parseOptionalName = (value: unknown): string | null | undefined => {
        if (value === undefined) return undefined;
        if (typeof value !== "string") return null;
        const name = value.trim();
        if (name.length > 100) return null;
        return name || undefined;
    };
    const firstName = parseOptionalName(data.firstName);
    const lastName = parseOptionalName(data.lastName);

    if (
        !username ||
        username.length > 100 ||
        typeof data.email !== "string" ||
        typeof data.password !== "string" ||
        typeof data.confirmpassword !== "string" ||
        firstName === null ||
        lastName === null
    ) {
        return null;
    }

    return {
        username,
        email: data.email.trim(),
        password: data.password,
        confirmpassword: data.confirmpassword,
        ...(firstName === undefined ? {} : { firstName }),
        ...(lastName === undefined ? {} : { lastName }),
    };
};

export const parseRefreshTokenInput = (body: unknown): string | null => {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    const token = (body as Record<string, unknown>).refreshToken;
    return typeof token === "string" && token.trim() ? token.trim() : null;
};

export const validateRegisterInput = (input: UserRegister): string | null => {
    try {
        validateEmail(input.email);
        validatePassword(input.password);
        validatePasswordConfirmation(input.password, input.confirmpassword);
        return null;
    } catch (error) {
        return error instanceof Error ? error.message : "Invalid registration details";
    }
};
