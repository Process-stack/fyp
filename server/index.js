import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { validateJwtSecrets } from "./services/auth/tokens.js";

validateJwtSecrets();
const app = createApp();
const port = Number(process.env.PORT || 5001);

const server = app.listen(port, "127.0.0.1", async () => {
  
  console.log(`Resume analysis API listening on http://127.0.0.1:${port}`);
  console.log(`Health check: http://127.0.0.1:${port}/api/health`);

  try {
    await connectDatabase(process.env.MONGODB_URI);
    app.locals.databaseReady = true;
    console.log("MongoDB Atlas connection successful.");
  } catch (error) {
    console.error(`MongoDB Atlas connection failed: ${error.message}`);
    console.error("Check MONGODB_URI and your Atlas database user and Network Access settings.");
    server.close(() => {
      process.exitCode = 1;
    });
  }
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  });
}
