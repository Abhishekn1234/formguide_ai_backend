import bcrypt from "bcryptjs";
import { ApplicantProfile } from "../../applicant-profile/models/ApplicantProfile";
import { sequelize } from "../../config/db";
import type { UserLogin } from "../dto/userlogin";
import type { User as UserAttributes } from "../dto/user";
import type { UserRegister } from "../dto/userregister";
import { UserRole } from "../../common/userroles";
import {
    validateEmail,
    validatePassword,
    validatePasswordConfirmation,
} from "../validation/emailvalidation";
import { User } from "../models/User";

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

export class UserServices {
    async login(body: UserLogin): Promise<Omit<UserAttributes, "password"> | null> {
        const user = await User.findOne({ where: { email: body.email } });

        if (!user || !(await bcrypt.compare(body.password, user.password))) {
            return null;
        }

        if (user.role === UserRole.APPLICANT) {
            await ApplicantProfile.findOrCreate({
                where: { userId: user.id },
                defaults: emptyApplicantProfile(user.id),
            });
        }

        return {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
        };
    }

    async register(body: UserRegister): Promise<Omit<UserAttributes, "password"> | null> {
        validateEmail(body.email);
        validatePassword(body.password);
        validatePasswordConfirmation(body.password, body.confirmpassword);

        const hashedPassword = await bcrypt.hash(body.password, 10);
        return sequelize.transaction(async (transaction) => {
            const existingUser = await User.findOne({
                where: { email: body.email },
                transaction,
            });
            if (existingUser) return null;

            const user = await User.create({
                username: body.username,
                email: body.email,
                password: hashedPassword,
                role: UserRole.APPLICANT,
            }, { transaction });

            await ApplicantProfile.create({
                ...emptyApplicantProfile(user.id),
                firstName: body.firstName ?? null,
                lastName: body.lastName ?? null,
            }, { transaction });

            return {
                id: user.id,
                email: user.email,
                username: user.username,
                role: user.role,
            };
        });
    }
}
