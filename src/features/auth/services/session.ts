import { Op, type WhereOptions } from "sequelize";
import { RefreshToken } from "../models/RefreshToken";
import type { AuthenticatedUser } from "../dto/user";
import {
    authenticatedUserFromPayload,
    createTokenPair,
    verifyRefreshTokenPayload,
    type IssuedTokens,
} from "./tokens";

export interface RotatedSession {
    user: AuthenticatedUser;
    tokens: IssuedTokens;
}

export class AuthSessionService {
    private async persist(userId: number, tokens: IssuedTokens): Promise<void> {
        await RefreshToken.create({
            userId,
            jti: tokens.refreshJti,
            expiresAt: tokens.refreshExpiresAt,
            revokedAt: null,
            replacedByJti: null,
        });
    }

    async issue(user: AuthenticatedUser): Promise<IssuedTokens> {
        const tokens = createTokenPair(user);
        await this.persist(user.id, tokens);
        return tokens;
    }

    async rotate(refreshToken: string): Promise<RotatedSession | null> {
        const payload = verifyRefreshTokenPayload(refreshToken);
        if (!payload) return null;

        const user = authenticatedUserFromPayload(payload);
        if (!user) return null;

        const record = await RefreshToken.findOne({
            where: { jti: payload.jti } as WhereOptions,
        });

        if (!record || record.revokedAt || record.expiresAt.getTime() <= Date.now()) {
            return null;
        }

        const tokens = createTokenPair(user);
        await this.persist(user.id, tokens);

        record.revokedAt = new Date();
        record.replacedByJti = tokens.refreshJti;
        await record.save();

        return { user, tokens };
    }

    async revoke(refreshToken: string): Promise<boolean> {
        const payload = verifyRefreshTokenPayload(refreshToken);
        if (!payload) return false;

        const [updated] = await RefreshToken.update(
            { revokedAt: new Date() },
            {
                where: {
                    jti: payload.jti,
                    revokedAt: { [Op.is]: null },
                } as WhereOptions,
            },
        );
        return updated > 0;
    }

    async revokeAllForUser(userId: number): Promise<number> {
        const [updated] = await RefreshToken.update(
            { revokedAt: new Date() },
            { where: { userId, revokedAt: { [Op.is]: null } } as WhereOptions },
        );
        return updated;
    }
}

export const authSessionService = new AuthSessionService();
