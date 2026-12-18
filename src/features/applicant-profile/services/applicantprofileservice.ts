import { ApplicantProfile } from "../models/ApplicantProfile";
import type { ApplicantProfileInput } from "../dto/applicantprofile";

export class ApplicantProfileService {
    async get(userId: number): Promise<ApplicantProfile | null> {
        return ApplicantProfile.findOne({ where: { userId } });
    }

    async save(userId: number, input: ApplicantProfileInput): Promise<ApplicantProfile> {
        const [profile] = await ApplicantProfile.findOrCreate({
            where: { userId },
            defaults: { userId, ...input },
        });
        if (!profile.isNewRecord) await profile.update(input);
        return profile;
    }
}
