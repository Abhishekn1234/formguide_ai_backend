import express from "express";
import { auditController } from "../controllers/auditcontroller";
import { authenticate, requireAdmin, requireStaff } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = auditController;

router.use(authenticate);

router.get("/", requireAdmin, (req, res) => controller.list(req, res));
router.get("/applications/:applicationId", requireStaff, (req, res) =>
    controller.forApplication(req, res),
);

export default router;
