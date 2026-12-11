import { User } from "../models/User.js";

// Use after authenticate. The role is read from the database, not the token,
// so a role change applies immediately.
export function requireRole(...roles) {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.auth.sub);
      if (!user) return res.status(401).json({ error: "User account is no longer available." });
      if (!roles.includes(user.role)) {
        return res.status(403).json({ error: "You do not have permission to do this." });
      }
      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}