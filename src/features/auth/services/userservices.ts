import bcrypt from "bcryptjs";
import { UniqueConstraintError, type WhereOptions } from "sequelize";
import { ApplicantProfile } from "../../applicant-profile/models/ApplicantProfile";
import { sequelize } from "../../config/db";
import type { UserLogin } from "../dto/userlogin";
import type { AuthenticatedUser } from "../dto/user";
import type { UserRegister } from "../dto/userregister";
import { UserRole } from "../../common/userroles";
import { AppError } from "../../common/errors";
import {
    validateEmail,
    validatePassword,
    validatePasswordConfirmation,
} from "../validation/emailvalidation";
import { User } from "../models/User";
import { RefreshToken } from "../models/RefreshToken";

const emptyApplicantProfile = (userId: number) => ({
    userId,
    firstName: null,
    lastName: null,
    dateOfBirth: null,
    phoneNumber: null,
    addressLine1: null,
    addressLine2: null,
    city: null,
    state: null,
    postalCode: null,
    country: null,
});

const toAuthenticated = (user: User): AuthenticatedUser => ({
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
});

export interface UserListFilter {
    role: UserRole | null;
}

export class UserServices {
    async login(body: UserLogin): Promise<AuthenticatedUser | null> {
        const user = await User.findOne({ where: { email: body.email.trim().toLowerCase() } });

        if (!user || !(await bcrypt.compare(body.password, user.password))) {
            return null;
        }

        if (user.role === UserRole.APPLICANT) {
            await ApplicantProfile.findOrCreate({
                where: { userId: user.id },
                defaults: emptyApplicantProfile(user.id),
            });
        }

        return toAuthenticated(user);
    }

    async register(body: UserRegister): Promise<AuthenticatedUser | null> {
        validateEmail(body.email);
        validatePassword(body.password);
        validatePasswordConfirmation(body.password, body.confirmpassword);

        const email = body.email.trim().toLowerCase();
        const hashedPassword = await bcrypt.hash(body.password, 10);

        try {
            return await sequelize.transaction(async (transaction) => {
                const existingUser = await User.findOne({
                    where: { email },
                    transaction,
                });
                if (existingUser) return null;

                const user = await User.create(
                    {
                        username: body.username,
                        email,
                        password: hashedPassword,
                        role: UserRole.APPLICANT,
                    },
                    { transaction },
                );

                await ApplicantProfile.create(
                    {
                        ...emptyApplicantProfile(user.id),
                        firstName: body.firstName ?? null,
                        lastName: body.lastName ?? null,
                    },
                    { transaction },
                );

                return toAuthenticated(user);
            });
        } catch (error) {
            if (error instanceof UniqueConstraintError) return null;
            throw error;
        }
    }

    async findById(id: number): Promise<User | null> {
        return User.findByPk(id, { attributes: { exclude: ["password"] } });
    }

    async list(
        filter: UserListFilter,
        page: { limit: number; offset: number },
    ): Promise<{ rows: User[]; count: number }> {
        const where = filter.role ? ({ role: filter.role } as WhereOptions) : undefined;

        return User.findAndCountAll({
            ...(where ? { where } : {}),
            attributes: { exclude: ["password"] },
            order: [["createdAt", "DESC"]],
            limit: page.limit,
            offset: page.offset,
        });
    }

    async changeRole(targetUserId: number, role: UserRole): Promise<AuthenticatedUser> {
        const user = await User.findByPk(targetUserId);
        if (!user) {
            throw AppError.notFound("User not found");
        }

        if (user.role === role) {
            return toAuthenticated(user);
        }

        if (user.role === UserRole.ADMIN) {
            const adminCount = await User.count({
                where: { role: UserRole.ADMIN } as WhereOptions,
            });
            if (adminCount <= 1) {
                throw AppError.conflict("At least one administrator account must remain");
            }
        }

        user.role = role;
        await user.save();

        await RefreshToken.destroy({ where: { userId: targetUserId } as WhereOptions });

        return toAuthenticated(user);
    }
}

export const userServices = new UserServices();
