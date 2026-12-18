import type { Response } from "express";
import type { AuthenticatedUser } from "../auth/dto/user";

export const getAuthenticatedUser = (response: Response): AuthenticatedUser =>
    response.locals.authUser as AuthenticatedUser;
