import mongoose from "mongoose";

// Remembers how many analyses a browser has made without an account.
// Kept apart from Analysis, because guest analyses are deleted after 24 hours.
const guestSchema = new mongoose.Schema(
  {
    _id: { type: String },
    analyses: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true }
  },
  { versionKey: false }
);

// MongoDB removes the record by itself once expiresAt has passed.
guestSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Guest = mongoose.model("Guest", guestSchema);
