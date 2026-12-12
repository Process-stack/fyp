import { Router } from "express";
import { listUsers, updateMyProfile, updateUserRole } from "../controllers/userController.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireRole } from "../middleware/requirerole.js";

const router = Router();

router.patch("/me/profile", authenticate, updateMyProfile);
router.get("/", authenticate, requireRole("employee", "admin", "super_admin"), listUsers);
router.patch("/:id/role", authenticate, requireRole("admin", "super_admin"), updateUserRole);

export default router;