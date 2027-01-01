import { Router } from "express";
import { getSubscription, listPlans, subscribe } from "../controllers/planController.js";
import { authenticate } from "../middleware/authenticate.js";

const router = Router();

router.get("/", listPlans);
router.get("/subscription", authenticate, getSubscription);
router.post("/subscription", authenticate, subscribe);

export default router;
