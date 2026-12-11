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
    phone: { type: String, trim: true, maxlength: 20 }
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