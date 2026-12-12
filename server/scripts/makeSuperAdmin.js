import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { User } from "../models/User.js";

const [email, employeeId, phone] = process.argv.slice(2);

try {
  if (!email || !employeeId || !phone) {
    throw new Error("Usage: node scripts/makeSuperAdmin.js <email> <employeeId> <phone>");
  }
  await connectDatabase(process.env.MONGODB_URI);
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new Error("Register this email first, then run the script again.");
  user.role = "super_admin";
  user.staffProfile = { employeeId, phone };
  await user.save();
  console.log(`${user.email} is now a super admin.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}