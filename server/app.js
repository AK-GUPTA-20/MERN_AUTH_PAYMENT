import express from "express";
import { config } from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
import { errorMiddleware } from "./middlewares/error.js";
import userRouter from "./routes/userRouter.js";
import { removeUnverifiedAccounts } from "./automation/removeUnverifiedAccounts.js";

// Load environment variables
if (process.env.NODE_ENV !== "production") {
  config({ path: "./config.env" });
}

export const app = express();

// CORS configuration
app.use(
  cors({
    origin: [process.env.FRONTEND_URL],
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  })
);

// Body parser middleware
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health check route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is working...",
  });
});

// API routes
app.use("/api/v1/user", userRouter);

// Automation route
app.get("/api/v1/automation/cleanup", async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const hasValidSecret = authHeader === `Bearer ${process.env.CRON_SECRET}`;

    if (!hasValidSecret) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized Access. Invalid Cron Secret.",
      });
    }

    console.log("✓ Authorized Cron Job started: Cleaning unverified accounts...");
    const deletedCount = await removeUnverifiedAccounts();

    res.status(200).json({
      success: true,
      message: `Cleanup successful. ${deletedCount} unverified accounts removed.`,
    });
  } catch (error) {
    console.error("⚠ Automation Error:", error);
    next(error);
  }
});

// Handle 404
app.all("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Error middleware
app.use(errorMiddleware);
