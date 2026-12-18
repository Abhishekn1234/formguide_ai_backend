import express from "express";
import { notificationController } from "../controllers/notificationcontroller";
import { authenticate } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = notificationController;

router.use(authenticate);

router.get("/", (req, res) => controller.list(req, res));
router.post("/read-all", (req, res) => controller.markAllRead(req, res));
router.patch("/:notificationId/read", (req, res) => controller.markRead(req, res));

export default router;
