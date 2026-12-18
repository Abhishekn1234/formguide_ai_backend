import express from "express";
import { documentController } from "../controllers/documentcontroller";
import { uploadSingleFile } from "../middleware/upload";
import { authenticate } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = documentController;

router.use(authenticate);

router.post("/", uploadSingleFile, (req, res) => controller.upload(req, res));
router.get("/application/:applicationId", (req, res) => controller.listForApplication(req, res));
router.get("/:documentId", (req, res) => controller.detail(req, res));
router.get("/:documentId/file", (req, res) => controller.download(req, res));
router.delete("/:documentId", (req, res) => controller.remove(req, res));
router.post("/:documentId/extract", (req, res) => controller.rerunExtraction(req, res));
router.get("/:documentId/fields", (req, res) => controller.listFields(req, res));
router.post("/:documentId/fields", (req, res) => controller.addManualField(req, res));
router.put("/:documentId/fields/:fieldId/confirm", (req, res) => controller.confirmField(req, res));
router.post("/:documentId/check", (req, res) => controller.runChecks(req, res));

export default router;
