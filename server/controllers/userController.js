import mongoose from "mongoose";
import { User } from "../models/User.js";

// Which accounts each role can see, and which it can change or assign.
const VIEWABLE = {
  employee: ["user"],
  admin: ["user", "employee"],
  super_admin: ["user", "employee", "admin", "super_admin"]
};
const MANAGEABLE = {
  admin: ["user", "employee"],
  super_admin: ["user", "employee", "admin"]
};

// The details each role may edit on their own profile.
const SELF_EDITABLE = {
  user: ["phone", "currentJobTitle", "experienceLevel", "targetJobTitle", "skills"],
  employee: ["workEmail", "phone"],
  admin: ["workEmail", "phone"],
  super_admin: ["workEmail", "phone"]
};

export async function listUsers(req, res, next) {
  try {
    const fields = req.user.role === "employee"
      ? "firstName lastName email role"
      : "firstName lastName email role staffProfile";
    const users = await User.find({ role: { $in: VIEWABLE[req.user.role] } })
      .select(fields)
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ users });
  } catch (error) {
    next(error);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const { role, staffProfile } = req.body ?? {};
    const allowed = MANAGEABLE[req.user.role];
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "User was not found." });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User was not found." });
    if (user.id === req.user.id || !allowed.includes(user.role) || !allowed.includes(role)) {
      return res.status(403).json({ error: "You do not have permission to make this change." });
    }

    user.role = role;
    user.staffProfile = role === "user"
      ? undefined
      : { ...user.staffProfile?.toObject(), ...staffProfile };
    user.refreshTokenHash = null; // the user must sign in again
    await user.save();

    res.json({
      user: { id: user.id, email: user.email, role: user.role, staffProfile: user.staffProfile }
    });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ error: error.message });
    if (error.code === 11000) {
      return res.status(409).json({ error: "This employee ID is already in use." });
    }
    next(error);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const user = await User.findById(req.auth.sub);
    if (!user) return res.status(401).json({ error: "User account is no longer available." });

    const body = req.body ?? {};
    const section = user.role === "user" ? "profile" : "staffProfile";
    const updates = {};
    for (const field of SELF_EDITABLE[user.role]) {
      // An empty value clears the detail.
      if (field in body) updates[field] = body[field] === "" ? undefined : body[field];
    }

    user[section] = { ...user[section]?.toObject(), ...updates };
    await user.save();

    res.json({ user: { id: user.id, email: user.email, role: user.role, [section]: user[section] } });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ error: error.message });
    next(error);
  }
}