import type { Request, Response } from "express";
import { UserServices } from "../services/userservices";
import { createAccessToken, createTokenPair, verifyRefreshToken } from "../services/tokens";
import {
    parseLoginInput,
    parseRefreshTokenInput,
    parseRegisterInput,
    validateRegisterInput,
} from "../validation/parseuserrequest";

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

        res.status(200).json({ user, tokens: createTokenPair(user) });
    }

    async refresh(req: Request, res: Response): Promise<void> {
        const refreshToken = parseRefreshTokenInput(req.body);
        if (!refreshToken) {
            res.status(400).json({ message: "Refresh token is required" });
            return;
        }

        const user = verifyRefreshToken(refreshToken);
        if (!user) {
            res.status(401).json({ message: "Invalid or expired refresh token" });
            return;
        }

        res.status(200).json({
            accessToken: createAccessToken(user),
            tokenType: "Bearer",
            expiresIn: 15 * 60,
        });
    }

    async register(req: Request, res: Response): Promise<void> {
        const input = parseRegisterInput(req.body);
        if (!input) {
            res.status(400).json({ message: "Username, email, password, and password confirmation are required" });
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

        res.status(201).json({ user });
    }
}
