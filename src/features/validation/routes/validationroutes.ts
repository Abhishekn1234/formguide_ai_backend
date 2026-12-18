import express from "express";
import { validationController } from "../controllers/validationcontroller";
import { authenticate } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = validationController;

router.use(authenticate);

router.post("/applications/:applicationId/check", (req, res) => controller.runForApplication(req, res));
router.get("/applications/:applicationId/issues", (req, res) => controller.listIssues(req, res));
router.patch("/issues/:issueId", (req, res) => controller.resolveIssue(req, res));

export default router;
