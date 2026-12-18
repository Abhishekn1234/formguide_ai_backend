import { UserRole } from "../../common";

export interface User {
    id: number;
    email: string;
    password: string;
    username: string;
    role: UserRole;
}

export type AuthenticatedUser = Omit<User, "password">;
