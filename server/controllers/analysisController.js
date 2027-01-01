import path from "node:path";
import mongoose from "mongoose";
import { Analysis } from "../models/Analysis.js";
import { User } from "../models/User.js";
import {
  analysisForClient,
  isLocked,
  isUnlimited,
  planRequired,
  takeFreeUse
} from "../services/access/freeUse.js";
import { createGuestId, guestAnalysisExpiry, takeGuestUse } from "../services/access/guests.js";
import { setGuestCookie } from "../services/auth/cookies.js";
import { extractResume } from "../services/ingestion/extractResume.js";
import { scoreResumeWithPages } from "../services/scoring/scoreResume.js";
import { createNameMaskAudit } from "../services/fairness/nameMaskAudit.js";
import { createAdvisory } from "../services/advisory/createAdvisory.js";
import { createPdfReport } from "../services/export/createPdfReport.js";

function parseWeights(value) {
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    throw Object.assign(new Error("Weights must be a valid JSON object."), { status: 400 });
  }
}

function getAnalysisId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw Object.assign(new Error("Analysis was not found."), { status: 404 });
  }
  return id;
}

// Scoping by owner means another user's analysis looks the same as a missing one.
function ownedBy(req) {
  if (req.auth) return { _id: getAnalysisId(req.params.id), owner: req.auth.sub };
  if (!req.guestId) throw Object.assign(new Error("Authentication is required."), { status: 401 });
  return { _id: getAnalysisId(req.params.id), guestId: req.guestId };
}

// The signed-in user, or null for a guest.
async function currentUser(req) {
  if (!req.auth) return null;
  const user = await User.findById(req.auth.sub);
  if (!user) {
    throw Object.assign(new Error("User account is no longer available."), { status: 401 });
  }
  return user;
}

// Decides who the new analysis belongs to and whether its result is locked.
async function useAnalysis(req, res) {
  const user = await currentUser(req);
  if (user) {
    const open = isUnlimited(user) || (await takeFreeUse(user.id, "analyses"));
    return { user, access: { owner: user._id, locked: !open } };
  }
  const guestId = req.guestId ?? createGuestId();
  const open = await takeGuestUse(guestId);
  setGuestCookie(res, guestId);
  return { user, access: { guestId, locked: !open, expiresAt: guestAnalysisExpiry() } };
}

function plainObject(value) {
  return typeof value?.toObject === "function" ? value.toObject() : value;
}

export async function createAnalysis(req, res, next) {
  try {
    const jobDescription = String(req.body.jobDescription || "").trim();
    if (jobDescription.length < 30 || jobDescription.length > 50000) {
      throw Object.assign(
        new Error("Job description must contain between 30 and 50,000 characters."),
        { status: 400 }
      );
    }
    const { text, pageCount } = await extractResume(req.file);
    const result = scoreResumeWithPages(text, jobDescription, parseWeights(req.body.weights), pageCount);
    // Counted only after the file was read and scored, so a bad file does not cost a free use.
    const { user, access } = await useAnalysis(req, res);
    const analysis = await Analysis.create({
      ...access,
      filename: path.basename(req.file.originalname).slice(0, 255),
      jobDescription,
      resumeText: text,
      pageCount,
      ...result
    });
    res.status(201).json({ analysis: analysisForClient(analysis, user) });
  } catch (error) {
    next(error);
  }
}

export async function listAnalyses(req, res, next) {
  try {
    const user = await currentUser(req);
    const analyses = await Analysis.find({ owner: req.auth.sub })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("-resumeText -jobDescription -explanations");
    res.json({ analyses: analyses.map((analysis) => analysisForClient(analysis, user)) });
  } catch (error) {
    next(error);
  }
}

export async function getAnalysis(req, res, next) {
  try {
    const analysis = await Analysis.findOne(ownedBy(req));
    if (!analysis) return res.status(404).json({ error: "Analysis was not found." });
    res.json({ analysis: analysisForClient(analysis, await currentUser(req)) });
  } catch (error) {
    next(error);
  }
}

export async function deleteAnalysis(req, res, next) {
  try {
    const analysis = await Analysis.findOneAndDelete(ownedBy(req));
    if (!analysis) return res.status(404).json({ error: "Analysis was not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function runFairnessAudit(req, res, next) {
  try {
    const analysis = await Analysis.findOne(ownedBy(req)).select("+resumeText");
    if (!analysis) return res.status(404).json({ error: "Analysis was not found." });
    const user = await currentUser(req);
    if (isLocked(analysis, user)) throw planRequired("Choose a plan to open this result.");
    analysis.fairnessAudit = createNameMaskAudit(
      analysis.resumeText,
      analysis.jobDescription,
      plainObject(analysis.weights),
      analysis.pageCount,
      analysis.score
    );
    await analysis.save();
    res.json({ analysis: analysisForClient(analysis, user) });
  } catch (error) {
    next(error);
  }
}

export async function requestAdvisory(req, res, next) {
  try {
    const analysis = await Analysis.findOne(ownedBy(req)).select("+resumeText");
    if (!analysis) return res.status(404).json({ error: "Analysis was not found." });
    const user = await currentUser(req);
    if (isLocked(analysis, user)) throw planRequired("Choose a plan to open this result.");
    analysis.advisory = await createAdvisory({
      resumeText: analysis.resumeText,
      jobDescription: analysis.jobDescription,
      score: analysis.score,
      pillars: plainObject(analysis.pillars),
      keywords: analysis.keywords
    });
    await analysis.save();
    res.json({ analysis: analysisForClient(analysis, user) });
  } catch (error) {
    next(error);
  }
}

export async function downloadReport(req, res, next) {
  try {
    const analysis = await Analysis.findOne(ownedBy(req));
    if (!analysis) return res.status(404).json({ error: "Analysis was not found." });
    const user = await currentUser(req);
    if (isLocked(analysis, user)) throw planRequired("Choose a plan to open this result.");
    const pdf = await createPdfReport(analysis);
    // Counted after the PDF is ready, so a failed report does not cost the free download.
    if (!isUnlimited(user) && !(await takeFreeUse(user.id, "downloads"))) {
      throw planRequired("You have used your free download. Choose a plan to download more.");
    }
    const safeFilename = analysis.filename.replace(/\.(pdf|docx)$/i, "").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="analysis-${safeFilename}.pdf"`,
      "Content-Length": pdf.length
    });
    res.send(pdf);
  } catch (error) {
    next(error);
  }
}

export async function compareAnalyses(req, res, next) {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length !== 2 || !ids.every(mongoose.isValidObjectId)) {
      throw Object.assign(new Error("Provide exactly two valid analysis IDs."), { status: 400 });
    }
    const found = await Analysis.find({ _id: { $in: ids }, owner: req.auth.sub }).select(
      "-resumeText -jobDescription -explanations"
    );
    const ordered = ids.map((id) => found.find((item) => item._id.toString() === id));
    if (ordered.some((item) => !item)) {
      return res.status(404).json({ error: "One or both analyses were not found." });
    }
    const user = await currentUser(req);
    if (ordered.some((item) => isLocked(item, user))) {
      throw planRequired("Choose a plan to open this result.");
    }
    res.json({ analyses: ordered.map((item) => analysisForClient(item, user)) });
  } catch (error) {
    next(error);
  }
}
