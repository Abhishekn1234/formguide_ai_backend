import type { Request, Response } from "express";
import { getAuthenticatedUser as currentUser } from "../../common/http";
import { ApplicantProfileService } from "../services/applicantprofileservice";
import { parseProfile } from "../validation/parseprofile";
import { AuditAction } from "../../common/auditaction";
import { auditContextFrom, auditService } from "../../audit/services/auditservice";

const profileService = new ApplicantProfileService();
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
                    "Provide at least one valid profile field. First and last name are required when supplied (max 100 characters), and date of birth must be YYYY-MM-DD or DD-MM-YYYY and not in the future.",
            });
            return;
        }

        const before = await profileService.get(currentUser(res).id);
        const profile = await profileService.save(currentUser(res).id, input);

        await auditService.record({
            actorId: currentUser(res).id,
            actorRole: currentUser(res).role,
            action: AuditAction.PROFILE_UPDATED,
            entityType: "applicant_profile",
            entityId: profile.id,
            before: before ? { ...before.get({ plain: true }) } : null,
            after: { ...profile.get({ plain: true }) },
            ...auditContextFrom(req),
        });

        res.status(200).json({ profile });
    }
}
