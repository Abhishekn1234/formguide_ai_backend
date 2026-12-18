import express from "express";
import { ApplicationController } from "../controllers/applicationcontroller";
import { authenticate, requireApplicant } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = new ApplicationController();

router.use(authenticate, requireApplicant);
router.get("/", (req, res) => controller.listMine(req, res));
router.post("/", (req, res) => controller.create(req, res));
router.get("/:applicationId", (req, res) => controller.getMine(req, res));
router.put("/:applicationId", (req, res) => controller.updateDraft(req, res));
router.post("/:applicationId/submit", (req, res) => controller.submit(req, res));

export default router;
