import { UserRole } from "../../common";

export type TokenType = "access" | "refresh";

export interface TokenPayload {
    sub: string;
    email: string;
    username: string;
    role: UserRole;
    typ: TokenType;
    iat: number;
    exp: number;
    jti: string;
}
