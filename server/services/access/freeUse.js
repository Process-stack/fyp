import { FREE_LIMITS } from "../../config/plans.js";
import { User } from "../../models/User.js";

const UNLIMITED_ROLES = ["admin", "super_admin"];

export function hasActivePlan(user) {
  return Boolean(user?.subscription?.expiresAt && user.subscription.expiresAt > new Date());
}

export function isUnlimited(user) {
  return Boolean(user) && (UNLIMITED_ROLES.includes(user.role) || hasActivePlan(user));
}

// Checks the limit and counts the use in one database step, so two requests sent
// at the same moment cannot both get the last free use. Returns false when none is left.
export async function takeFreeUse(userId, kind) {
  const field = `usage.${kind}`;
  const result = await User.updateOne(
    // "not >= limit" also matches older accounts that have no usage saved yet.
    { _id: userId, [field]: { $not: { $gte: FREE_LIMITS[kind] } } },
    { $inc: { [field]: 1 } }
  );
  return result.modifiedCount === 1;
}

// A locked result opens while its owner has a plan, and locks again when the plan ends.
export function isLocked(analysis, user) {
  return Boolean(analysis.locked) && !isUnlimited(user);
}

// Locked results leave the server without the score or any details. Hiding them only
// in the browser would not be enough, because developer tools can undo a blur.
export function analysisForClient(analysis, user) {
  if (isLocked(analysis, user)) {
    return {
      _id: analysis._id,
      filename: analysis.filename,
      createdAt: analysis.createdAt,
      locked: true
    };
  }
  return { ...analysis.toJSON(), locked: false };
}

export function planRequired(message) {
  return Object.assign(new Error(message), { status: 402 });
}

export function accessSummary(user) {
  const left = (kind) => Math.max(0, FREE_LIMITS[kind] - (user.usage?.[kind] ?? 0));
  const active = hasActivePlan(user);
  return {
    unlimited: isUnlimited(user),
    freeAnalysesLeft: left("analyses"),
    freeDownloadsLeft: left("downloads"),
    plan: active ? user.subscription.plan : null,
    planEndsAt: active ? user.subscription.expiresAt : null
  };
}
