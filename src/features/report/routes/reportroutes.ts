import express from "express";
import { reportController } from "../controllers/reportcontroller";
import { authenticate, requireStaff } from "../../auth/middleware/authenticate";

const router = express.Router();

router.use(authenticate, requireStaff);

router.get("/summary", (req, res) => reportController.summary(req, res));

export default router;
