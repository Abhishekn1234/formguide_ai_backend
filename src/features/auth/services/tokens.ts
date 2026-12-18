import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { UserRole } from "../../common/userroles";
import { parseEnumValue } from "../../common/validation/parseenum";
import type { AuthenticatedUser } from "../dto/user";
import type { TokenPayload, TokenType } from "../dto/tokenpayload";

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

export const accessTokenTtlSeconds = ACCESS_TTL_SECONDS;
export const refreshTokenTtlSeconds = REFRESH_TTL_SECONDS;

const getSecret = (type: TokenType): string => {
    const name = type === "access" ? "ACCESS_TOKEN_SECRET" : "REFRESH_TOKEN_SECRET";
    const secret = process.env[name];
    if (!secret || Buffer.byteLength(secret) < 32) {
        throw new Error(`${name} must be configured with at least 32 characters`);
    }
    return secret;
};

const sign = (payload: TokenPayload, type: TokenType): string => {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const content = `${header}.${body}`;
    const signature = createHmac("sha256", getSecret(type)).update(content).digest("base64url");
    return `${content}.${signature}`;
};

const verify = (token: string, expectedType: TokenType): TokenPayload | null => {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerPart, bodyPart, signaturePart] = parts;
    if (!headerPart || !bodyPart || !signaturePart) return null;

    const content = `${headerPart}.${bodyPart}`;
    const expected = createHmac("sha256", getSecret(expectedType)).update(content).digest();
    const actual = Buffer.from(signaturePart, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

    try {
        const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8")) as {
            alg?: string;
            typ?: string;
        };
        const payload = JSON.parse(
            Buffer.from(bodyPart, "base64url").toString("utf8"),
        ) as TokenPayload;

        if (
            header.alg !== "HS256" ||
            header.typ !== "JWT" ||
            payload.typ !== expectedType ||
            typeof payload.sub !== "string" ||
            typeof payload.email !== "string" ||
            typeof payload.username !== "string" ||
            typeof payload.jti !== "string" ||
            typeof payload.exp !== "number" ||
            payload.exp <= Math.floor(Date.now() / 1000) ||
            !parseEnumValue(payload.role, Object.values(UserRole))
        ) {
            return null;
        }
        return payload;
    } catch {
        return null;
    }
};

const buildPayload = (
    user: AuthenticatedUser,
    typ: TokenType,
    ttl: number,
): TokenPayload => {
    const iat = Math.floor(Date.now() / 1000);
    return {
        sub: String(user.id),
        email: user.email,
        username: user.username,
        role: user.role,
        typ,
        iat,
        exp: iat + ttl,
        jti: randomUUID(),
    };
};

export interface IssuedTokens {
    accessToken: string;
    refreshToken: string;
    tokenType: "Bearer";
    expiresIn: number;
    refreshExpiresIn: number;
    refreshJti: string;
    refreshExpiresAt: Date;
}

export const authenticatedUserFromPayload = (payload: TokenPayload): AuthenticatedUser | null => {
    const id = Number(payload.sub);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    return { id, email: payload.email, username: payload.username, role: payload.role };
};

export const createAccessToken = (user: AuthenticatedUser): string =>
    sign(buildPayload(user, "access", ACCESS_TTL_SECONDS), "access");

export const createTokenPair = (user: AuthenticatedUser): IssuedTokens => {
    const accessPayload = buildPayload(user, "access", ACCESS_TTL_SECONDS);
    const refreshPayload = buildPayload(user, "refresh", REFRESH_TTL_SECONDS);

    return {
        accessToken: sign(accessPayload, "access"),
        refreshToken: sign(refreshPayload, "refresh"),
        tokenType: "Bearer",
        expiresIn: ACCESS_TTL_SECONDS,
        refreshExpiresIn: REFRESH_TTL_SECONDS,
        refreshJti: refreshPayload.jti,
        refreshExpiresAt: new Date(refreshPayload.exp * 1000),
    };
};

export const verifyAccessToken = (token: string): AuthenticatedUser | null => {
    const payload = verify(token, "access");
    return payload ? authenticatedUserFromPayload(payload) : null;
};

export const verifyRefreshTokenPayload = (token: string): TokenPayload | null =>
    verify(token, "refresh");
