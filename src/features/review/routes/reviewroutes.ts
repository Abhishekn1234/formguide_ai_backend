import express from "express";
import { reviewController } from "../controllers/reviewcontroller";
import { authenticate, requireStaff } from "../../auth/middleware/authenticate";

const router = express.Router();
const controller = reviewController;

router.use(authenticate);

router.get("/queue", requireStaff, (req, res) => controller.queue(req, res));
router.get("/applications/:applicationId/comments", (req, res) => controller.comments(req, res));
router.post("/applications/:applicationId/comments", requireStaff, (req, res) =>
    controller.addComment(req, res),
);
router.patch("/applications/:applicationId/comments/:commentId/resolve", requireStaff, (req, res) =>
    controller.resolveComment(req, res),
);
router.get("/applications/:applicationId/history", (req, res) =>
    controller.reviewHistory(req, res),
);
router.post("/applications/:applicationId/decision", requireStaff, (req, res) =>
    controller.decide(req, res),
);

export default router;
