import mongoose from "mongoose";

export const ROLES = ["user", "employee", "admin", "super_admin"];

const REQUIRED_STAFF_FIELDS = {
  employee: ["employeeId", "department", "jobTitle"],
  admin: ["employeeId", "department", "phone"],
  super_admin: ["employeeId", "phone"]
};

const staffProfileSchema = new mongoose.Schema(
  {
    employeeId: { type: String, trim: true, maxlength: 30 },
    department: { type: String, trim: true, maxlength: 80 },
    jobTitle: { type: String, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, maxlength: 20 },
    workEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    }
  },
  { _id: false }
);

export const EXPERIENCE_LEVELS = ["student", "entry", "mid", "senior"];

// Extra details a job seeker (role "user") can add to their own profile.
const profileSchema = new mongoose.Schema(
  {
    phone: { type: String, trim: true, maxlength: 20 },
    currentJobTitle: { type: String, trim: true, maxlength: 80 },
    experienceLevel: { type: String, enum: EXPERIENCE_LEVELS },
    targetJobTitle: { type: String, trim: true, maxlength: 80 },
    skills: {
      type: [{ type: String, trim: true, maxlength: 40 }],
      validate: {
        validator: (value) => value.length <= 30,
        message: "You can list at most 30 skills."
      }
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    dob: {
      type: Date,
      required: true,
      validate: {
        validator: (value) => value <= new Date(),
        message: "Date of birth cannot be in the future."
      }
    },
    address: { type: String, required: true, trim: true, maxlength: 500 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "user", required: true },
    // Existing accounts stay verified; new registrations are set to false explicitly.
    isVerified: { type: Boolean, default: true },
    otpHash: { type: String, select: false, default: null },
    otpExpiresAt: { type: Date, select: false, default: null },
    otpSentAt: { type: Date, select: false, default: null },
    resetOtpHash: { type: String, select: false, default: null },
    resetOtpExpiresAt: { type: Date, select: false, default: null },
    resetOtpSentAt: { type: Date, select: false, default: null },
    resetOtpAttempts: { type: Number, select: false, default: 0 },
    // Free uses already taken. Deleting an analysis does not give one back.
    usage: {
      analyses: { type: Number, default: 0 },
      downloads: { type: Number, default: 0 }
    },
    subscription: {
      plan: { type: String },
      startedAt: { type: Date },
      expiresAt: { type: Date }
    },
    profile: { type: profileSchema, default: undefined },
    staffProfile: { type: staffProfileSchema, default: undefined },
    refreshTokenHash: { type: String, select: false, default: null }
  },
  { timestamps: true, versionKey: false }
);

userSchema.index({ "staffProfile.employeeId": 1 }, { unique: true, sparse: true });

userSchema.pre("validate", function () {
  for (const field of REQUIRED_STAFF_FIELDS[this.role] ?? []) {
    if (!this.staffProfile?.[field]) {
      this.invalidate(`staffProfile.${field}`, `${field} is required for the ${this.role} role.`);
    }
  }
});

export const User = mongoose.model("User", userSchema);