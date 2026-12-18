import express from "express";
import { DocumentConfigController } from "../controllers/documentconfigcontroller";
import { authenticate, requireAdmin, requireStaff } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = new DocumentConfigController();

router.use(authenticate);

router.get("/categories", (req, res) => controller.listCategories(req, res));
router.post("/categories", requireAdmin, (req, res) => controller.createCategory(req, res));
router.put("/categories/:categoryId", requireAdmin, (req, res) => controller.updateCategory(req, res));

router.get(
    "/application-types/:applicationTypeId/requirements",
    (req, res) => controller.listRequirements(req, res),
);
router.post(
    "/application-types/:applicationTypeId/requirements",
    requireAdmin,
    (req, res) => controller.createRequirement(req, res),
);
router.put("/requirements/:requirementId", requireAdmin, (req, res) =>
    controller.updateRequirement(req, res),
);
router.delete("/requirements/:requirementId", requireAdmin, (req, res) =>
    controller.deleteRequirement(req, res),
);

router.get("/rules", requireStaff, (req, res) => controller.listRules(req, res));
router.post("/rules", requireAdmin, (req, res) => controller.createRule(req, res));
router.put("/rules/:ruleId", requireAdmin, (req, res) => controller.updateRule(req, res));
router.delete("/rules/:ruleId", requireAdmin, (req, res) => controller.deleteRule(req, res));

export default router;
