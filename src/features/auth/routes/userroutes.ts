import express from "express";
import { UserController } from "../controllers/usercontroller";

const router = express.Router();
const userController = new UserController();

router.post("/login", (req, res) => userController.login(req, res));
router.post("/refresh", (req, res) => userController.refresh(req, res));
router.post("/register", (req, res) => userController.register(req, res));

export default router;
