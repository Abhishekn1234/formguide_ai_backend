import express from "express";
import { ApplicantProfileController } from "../controllers/applicantprofilecontroller";
import { authenticate, requireApplicant } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = new ApplicantProfileController();

router.use(authenticate, requireApplicant);
router.get("/me", (req, res) => controller.getMine(req, res));
router.put("/me", (req, res) => controller.saveMine(req, res));

export default router;
