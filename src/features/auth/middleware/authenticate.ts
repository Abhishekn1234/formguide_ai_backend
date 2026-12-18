import type { NextFunction, Request, Response } from "express";
import { UserRole } from "../../common/userroles";
import type { AuthenticatedUser } from "../dto/user";
import { User } from "../models/User";
import { verifyAccessToken } from "../services/tokens";

export interface AuthRequest extends Request {
    user?: AuthenticatedUser;
}

export const protect = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    const authorization = req.header("Authorization");
    const match = authorization?.match(/^Bearer\s+(.+)$/i);
    const token = match?.[1];
    const tokenUser = token ? verifyAccessToken(token) : null;

    if (!tokenUser) {
        res.status(401).json({ message: "A valid access token is required" });
        return;
    }

    const userRecord = await User.findByPk(tokenUser.id);
    if (!userRecord) {
        res.status(401).json({ message: "User not found" });
        return;
    }

    const user: AuthenticatedUser = {
        id: userRecord.id,
        email: userRecord.email,
        username: userRecord.username,
        role: userRecord.role,
    };
    req.user = user;
    res.locals.authUser = user;
    next();
};

export const authenticate = protect;

export const authorizeRoles = (...allowedRoles: UserRole[]) =>
    (req: AuthRequest, res: Response, next: NextFunction): void => {
        const user = req.user ?? (res.locals.authUser as AuthenticatedUser | undefined);
        if (!user) {
            res.status(401).json({ message: "Not authenticated" });
            return;
        }

        if (!allowedRoles.includes(user.role)) {
            res.status(403).json({ message: `Access denied for role: ${user.role}` });
            return;
        }
        next();
    };

export const requireAdmin = authorizeRoles(UserRole.ADMIN);
export const requireApplicant = authorizeRoles(UserRole.APPLICANT);
export const requireReviewer = authorizeRoles(UserRole.REVIEWER);
export const requireReviewerOrAdmin = authorizeRoles(UserRole.REVIEWER, UserRole.ADMIN);
export const requireStaff = authorizeRoles(UserRole.REVIEWER, UserRole.ADMIN);
