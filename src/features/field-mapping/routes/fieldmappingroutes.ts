import express from "express";
import { fieldMappingController } from "../controllers/fieldmappingcontroller";
import { authenticate, requireAdmin, requireStaff } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = fieldMappingController;

router.use(authenticate);

router.get("/requirements/:documentRequirementId", requireStaff, (req, res) =>
    controller.list(req, res),
);
router.post("/requirements/:documentRequirementId", requireAdmin, (req, res) =>
    controller.create(req, res),
);
router.put("/:mappingId", requireAdmin, (req, res) => controller.update(req, res));
router.delete("/:mappingId", requireAdmin, (req, res) => controller.remove(req, res));

export default router;
