import { ApplicantProfile } from "../models/ApplicantProfile";
import type { ApplicantProfileInput } from "../dto/applicantprofile";

export class ApplicantProfileService {
    async get(userId: number): Promise<ApplicantProfile | null> {
        return ApplicantProfile.findOne({ where: { userId } });
    }

    async save(
        userId: number,
        input: Partial<ApplicantProfileInput>,
    ): Promise<ApplicantProfile> {
        const [profile, created] = await ApplicantProfile.findOrCreate({
            where: { userId },
            defaults: { userId, ...input },
        });

        if (!created && Object.keys(input).length > 0) {
            await profile.update(input);
        }

        return profile;
    }
}
