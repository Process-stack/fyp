import { PAYMENT_NOTICE, PLANS } from "../config/plans.js";
import { User } from "../models/User.js";
import { accessSummary, isUnlimited } from "../services/access/freeUse.js";

export function listPlans(req, res) {
  res.json({ plans: PLANS, demo: true, notice: PAYMENT_NOTICE });
}

export async function getSubscription(req, res, next) {
  try {
    const user = await User.findById(req.auth.sub);
    if (!user) return res.status(401).json({ error: "User account is no longer available." });
    res.json({ access: accessSummary(user) });
  } catch (error) {
    next(error);
  }
}

// Demo payment: only the plan ID is read. Anything else in the request is ignored.
export async function subscribe(req, res, next) {
  try {
    const plan = PLANS.find((item) => item.id === req.body?.planId);
    if (!plan) return res.status(400).json({ error: "Choose one of the available plans." });

    const user = await User.findById(req.auth.sub);
    if (!user) return res.status(401).json({ error: "User account is no longer available." });
    if (isUnlimited(user)) {
      return res.status(409).json({ error: "This account already has unlimited use." });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + plan.days * 24 * 60 * 60 * 1000);
    user.subscription = { plan: plan.id, startedAt, expiresAt };
    await user.save();
    res.status(201).json({ access: accessSummary(user), demo: true, notice: PAYMENT_NOTICE });
  } catch (error) {
    next(error);
  }
}
