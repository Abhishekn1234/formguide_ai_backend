import express from "express";
import { aiController } from "../controllers/aicontroller";
import { authenticate } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = aiController;

router.get("/status", (req, res) => controller.status(req, res));

router.use(authenticate);

router.post("/issues/:issueId/explain", (req, res) => controller.explainIssue(req, res));
router.post("/applications/:applicationId/explain", (req, res) =>
    controller.explainApplication(req, res),
);
router.get("/applications/:applicationId/explanations", (req, res) =>
    controller.listExplanations(req, res),
);

export default router;
