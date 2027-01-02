import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import {
  compareAnalyses,
  createAnalysis,
  deleteAnalysis,
  downloadReport,
  getAnalysis,
  listAnalyses,
  requestAdvisory,
  runFairnessAudit
} from "../controllers/analysisController.js";
import { GUEST_ANALYSES_PER_IP } from "../config/plans.js";
import { authenticate, authenticateOrGuest } from "../middleware/authenticate.js";

const router = Router();
const maxUploadMb = Number(process.env.MAX_UPLOAD_MB || 10);
if (!Number.isInteger(maxUploadMb) || maxUploadMb < 1 || maxUploadMb > 50) {
  throw new Error("MAX_UPLOAD_MB must be a whole number between 1 and 50.");
}
const upload = multer({
  storage: multer.memoryStorage(),
  defParamCharset: "utf8", // browsers send file names as UTF-8, e.g. "José.pdf"
  limits: {
    fileSize: maxUploadMb * 1024 * 1024,
    // 50,000 characters can take up to four bytes each in non-English text.
    fieldSize: 200 * 1024,
    fields: 2,
    files: 1,
    parts: 3
  },
  fileFilter: (req, file, callback) => {
    const extension = file.originalname.toLowerCase().split(".").pop();
    if (!["pdf", "docx"].includes(extension)) {
      return callback(Object.assign(new Error("Only PDF and DOCX resumes are supported."), {
        status: 415
      }));
    }
    callback(null, true);
  }
});
const advisoryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Advisory request limit reached. Try again later." }
});

const guestLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: GUEST_ANALYSES_PER_IP,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) => Boolean(req.auth),
  skipFailedRequests: true,
  message: { error: "Guest analysis limit reached for today. Log in to continue." }
});

// Guests can make an analysis and see its result. These checks run before the upload is read.
router.post("/", authenticateOrGuest, guestLimiter, upload.single("resume"), createAnalysis);
router.get("/:id", authenticateOrGuest, getAnalysis);
router.post("/:id/fairness", authenticateOrGuest, runFairnessAudit);

// Everything else needs an account.
router.use(authenticate);
router.get("/", listAnalyses);
router.post("/compare", compareAnalyses);
router.get("/:id/report", downloadReport);
router.post("/:id/advisory", advisoryLimiter, requestAdvisory);
router.delete("/:id", deleteAnalysis);

export default router;
