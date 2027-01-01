import mongoose from "mongoose";

const analysisSchema = new mongoose.Schema(
  {
    // An analysis belongs to an account, or to a guest until they log in.
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
      required() {
        return !this.guestId;
      }
    },
    guestId: { type: String, index: true },
    expiresAt: { type: Date }, // set for guest analyses only
    locked: { type: Boolean, default: false },
    filename: { type: String, required: true, maxlength: 255 },
    jobDescription: { type: String, required: true, maxlength: 50000 },
    resumeText: { type: String, required: true, maxlength: 150000, select: false },
    pageCount: { type: Number, default: 1 },
    score: { type: Number, required: true, min: 0, max: 100 },
    weights: {
      relevance: { type: Number, required: true, min: 0, max: 100 },
      ats: { type: Number, required: true, min: 0, max: 100 },
      formatting: { type: Number, required: true, min: 0, max: 100 }
    },
    pillars: {
      relevance: { type: Number, required: true, min: 0, max: 100 },
      ats: { type: Number, required: true, min: 0, max: 100 },
      formatting: { type: Number, required: true, min: 0, max: 100 }
    },
    keywords: {
      matched: [{ type: String }],
      missing: [{ type: String }],
      it: {
        jobKeywords: [{ type: String }],
        matched: [{ type: String }],
        missing: [{ type: String }],
        matchedCount: { type: Number, default: 0 },
        missingCount: { type: Number, default: 0 },
        coverage: { type: Number, min: 0, max: 100, default: null }
      }
    },
    explanations: [
      {
        sentence: { type: String, required: true },
        matchedTerms: [{ type: String }],
        relevance: { type: Number, min: 0, max: 100 }
      }
    ],
    metrics: {
      ats: { type: mongoose.Schema.Types.Mixed, required: true },
      formatting: { type: mongoose.Schema.Types.Mixed, required: true }
    },
    fairnessAudit: { type: mongoose.Schema.Types.Mixed, default: null },
    advisory: { type: String, default: null, maxlength: 6000 }
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      // The extracted CV text and guest ID are only needed on the server, so never send them back.
      transform(document, json) {
        delete json.resumeText;
        delete json.guestId;
        return json;
      }
    }
  }
);

// MongoDB deletes an analysis once expiresAt has passed. Analyses in an account have no expiresAt.
analysisSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Analysis = mongoose.model("Analysis", analysisSchema);
