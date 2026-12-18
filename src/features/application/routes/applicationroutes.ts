import express from "express";
import { ApplicationController } from "../controllers/applicationcontroller";
import { authenticate, requireApplicant } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = new ApplicationController();

router.use(authenticate);

router.get("/", requireApplicant, (req, res) => controller.listMine(req, res));
router.post("/", requireApplicant, (req, res) => controller.create(req, res));

router.get("/:applicationId", (req, res) => controller.detail(req, res));
router.get("/:applicationId/history", (req, res) => controller.history(req, res));

router.put("/:applicationId", requireApplicant, (req, res) => controller.updateDraft(req, res));
router.post("/:applicationId/submit", requireApplicant, (req, res) => controller.submit(req, res));

export default router;
