import express from "express";
import { UserController } from "../controllers/usercontroller";
import { authenticate, requireAdmin } from "../middleware/authenticate";

const router = express.Router();
const userController = new UserController();

router.post("/login", (req, res) => userController.login(req, res));
router.post("/refresh", (req, res) => userController.refresh(req, res));
router.post("/register", (req, res) => userController.register(req, res));
router.post("/logout", authenticate, (req, res) => userController.logout(req, res));
router.get("/me", authenticate, (req, res) => userController.me(req, res));

router.get("/admin/users", authenticate, requireAdmin, (req, res) =>
    userController.listUsers(req, res),
);
router.patch("/admin/users/:userId/role", authenticate, requireAdmin, (req, res) =>
    userController.changeRole(req, res),
);

export default router;
