import { randomBytes } from "node:crypto";
import { FREE_LIMITS, GUEST_ANALYSIS_HOURS, GUEST_COOKIE_DAYS } from "../../config/plans.js";
import { Analysis } from "../../models/Analysis.js";
import { Guest } from "../../models/Guest.js";
import { isUnlimited, takeFreeUse } from "./freeUse.js";

const HOUR = 60 * 60 * 1000;

export function createGuestId() {
  return randomBytes(32).toString("hex");
}

export function readGuestId(req) {
  const id = req.cookies?.guestId;
  return typeof id === "string" && /^[a-f0-9]{64}$/.test(id) ? id : null;
}

// Counts this analysis and returns true when the guest still had a free one.
export async function takeGuestUse(guestId) {
  const before = await Guest.findOneAndUpdate(
    { _id: guestId },
    {
      $inc: { analyses: 1 },
      $set: { expiresAt: new Date(Date.now() + GUEST_COOKIE_DAYS * 24 * HOUR) }
    },
    { upsert: true, returnDocument: "before" }
  );
  return (before?.analyses ?? 0) < FREE_LIMITS.analyses;
}

export function guestAnalysisExpiry() {
  return new Date(Date.now() + GUEST_ANALYSIS_HOURS * HOUR);
}

// Runs at login: the guest's analyses move into the account and are no longer deleted.
// An open one uses up the account's free analysis, or locks if that was already used.
export async function moveGuestAnalyses(guestId, user) {
  if (!guestId) return;
  const analyses = await Analysis.find({ guestId }).select("locked").sort({ createdAt: 1 });
  for (const analysis of analyses) {
    const open = !analysis.locked && (isUnlimited(user) || (await takeFreeUse(user.id, "analyses")));
    await Analysis.updateOne(
      { _id: analysis._id, guestId },
      { $set: { owner: user._id, locked: !open }, $unset: { guestId: 1, expiresAt: 1 } }
    );
  }
}
