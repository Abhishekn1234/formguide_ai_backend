import type { Request, Response } from "express";
import type { AuthenticatedUser } from "../../auth/dto/user";
import { ApplicantProfileService } from "../services/applicantprofileservice";
import { parseProfile } from "../validation/parseprofile";

const profileService = new ApplicantProfileService();
const currentUser = (res: Response): AuthenticatedUser =>
    res.locals.authUser as AuthenticatedUser;

export class ApplicantProfileController {
    async getMine(_req: Request, res: Response): Promise<void> {
        const profile = await profileService.get(currentUser(res).id);
        if (!profile) {
            res.status(404).json({ message: "Applicant profile not found" });
            return;
        }
        res.status(200).json({ profile });
    }

    async saveMine(req: Request, res: Response): Promise<void> {
        const input = parseProfile(req.body);
        if (!input) {
            res.status(400).json({
                message:
                    "Provide valid profile fields. First and last name are required; date of birth must be YYYY-MM-DD and not in the future.",
            });
            return;
        }
        const profile = await profileService.save(currentUser(res).id, input);
        res.status(200).json({ profile });
    }
}
