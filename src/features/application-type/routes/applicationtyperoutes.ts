import express from "express";
import { ApplicationTypeController } from "../controllers/applicationtypecontroller";
import { authenticate, requireAdmin } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = new ApplicationTypeController();

router.use(authenticate);
router.get("/", (req, res) => controller.list(req, res));
router.get("/:typeId", (req, res) => controller.get(req, res));
router.post("/", requireAdmin, (req, res) => controller.create(req, res));
router.put("/:typeId", requireAdmin, (req, res) => controller.update(req, res));
router.post("/:typeId/checklist", requireAdmin, (req, res) => controller.addChecklistItem(req, res));
router.put("/:typeId/checklist/:itemId", requireAdmin, (req, res) => controller.updateChecklistItem(req, res));
router.delete("/:typeId/checklist/:itemId", requireAdmin, (req, res) => controller.deleteChecklistItem(req, res));

export default router;
