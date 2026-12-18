import type { Request, Response } from "express";
import { UserServices } from "../services/userservices";
import { authSessionService } from "../services/session";
import {
    parseLoginInput,
    parseRefreshTokenInput,
    parseRegisterInput,
    validateRegisterInput,
} from "../validation/parseuserrequest";
import { parseRefreshBody, parseRoleUpdate, parseUserFilter } from "../validation/parseuseradmin";
import { parsePagination } from "../../common/validation/parsepagination";
import { parsePositiveId } from "../../common/validation/parsepositiveid";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import { AuditAction } from "../../common/auditaction";
import { auditContextFrom, auditService } from "../../audit/services/auditservice";
import { ApplicantProfile } from "../../applicant-profile/models/ApplicantProfile";

const userServices = new UserServices();

export class UserController {
    async login(req: Request, res: Response): Promise<void> {
        const input = parseLoginInput(req.body);
        if (!input) {
            res.status(400).json({ message: "Email and password are required" });
            return;
        }

        const user = await userServices.login(input);

        if (!user) {
            res.status(401).json({ message: "Invalid email or password" });
            return;
        }

        const tokens = await authSessionService.issue(user);
        await auditService.record({
            actorId: user.id,
            actorRole: user.role,
            action: AuditAction.USER_LOGIN,
            entityType: "user",
            entityId: user.id,
            ...auditContextFrom(req),
        });

        res.status(200).json({ user, tokens });
    }

    async refresh(req: Request, res: Response): Promise<void> {
        const refreshToken = parseRefreshTokenInput(req.body);
        if (!refreshToken) {
            res.status(400).json({ message: "Refresh token is required" });
            return;
        }

        const rotated = await authSessionService.rotate(refreshToken);
        if (!rotated) {
            res.status(401).json({ message: "Invalid, expired or already used refresh token" });
            return;
        }

        await auditService.record({
            actorId: rotated.user.id,
            actorRole: rotated.user.role,
            action: AuditAction.TOKEN_REFRESHED,
            entityType: "user",
            entityId: rotated.user.id,
            ...auditContextFrom(req),
        });

        res.status(200).json({ user: rotated.user, tokens: rotated.tokens });
    }

    async logout(req: Request, res: Response): Promise<void> {
        const { refreshToken } = parseRefreshBody(req.body);
        const user = currentUser(res);
        const revoked = refreshToken ? await authSessionService.revoke(refreshToken) : false;

        await auditService.record({
            actorId: user.id,
            actorRole: user.role,
            action: AuditAction.USER_LOGOUT,
            entityType: "user",
            entityId: user.id,
            after: { refreshTokenRevoked: revoked },
            ...auditContextFrom(req),
        });

        res.status(200).json({ message: "Signed out", refreshTokenRevoked: revoked });
    }

    async me(_req: Request, res: Response): Promise<void> {
        const user = currentUser(res);
        const profile = await ApplicantProfile.findOne({ where: { userId: user.id } });
        res.status(200).json({ user, profile });
    }

    async register(req: Request, res: Response): Promise<void> {
        const input = parseRegisterInput(req.body);
        if (!input) {
            res
                .status(400)
                .json({ message: "Username, email, password, and password confirmation are required" });
            return;
        }
        const validationError = validateRegisterInput(input);
        if (validationError) {
            res.status(400).json({ message: validationError });
            return;
        }

        const user = await userServices.register(input);

        if (!user) {
            res.status(409).json({ message: "An account with this email already exists" });
            return;
        }

        const tokens = await authSessionService.issue(user);
        await auditService.record({
            actorId: user.id,
            actorRole: user.role,
            action: AuditAction.USER_REGISTERED,
            entityType: "user",
            entityId: user.id,
            ...auditContextFrom(req),
        });

        res.status(201).json({ user, tokens });
    }

    async listUsers(req: Request, res: Response): Promise<void> {
        const page = parsePagination(req.query as Record<string, unknown>);
        const result = await userServices.list(
            parseUserFilter(req.query as Record<string, unknown>),
            page,
        );
        res.status(200).json({
            users: result.rows,
            total: result.count,
            limit: page.limit,
            offset: page.offset,
        });
    }

    async changeRole(req: Request, res: Response): Promise<void> {
        const userId = parsePositiveId(req.params.userId);
        const input = parseRoleUpdate(req.body);
        if (!userId || !input) {
            res.status(400).json({ message: "Provide a valid user id and role" });
            return;
        }

        const user = await userServices.changeRole(userId, input.role);
        await auditService.record({
            actorId: currentUser(res).id,
            actorRole: currentUser(res).role,
            action: AuditAction.USER_ROLE_CHANGED,
            entityType: "user",
            entityId: userId,
            after: { role: input.role },
            ...auditContextFrom(req),
        });

        res.status(200).json({ user });
    }
}
