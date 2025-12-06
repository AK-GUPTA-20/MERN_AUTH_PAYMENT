import mongoose from "mongoose";

export const connection = async () => {
  if (mongoose.connection.readyState >= 1) return;

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✓ Connected to database.");
  } catch (err) {
    console.error("⚠ MongoDB connection error:", err);
    throw err;
  }

  mongoose.connection.on("disconnected", () => {
    console.log("⚠ MongoDB disconnected");
  });

  mongoose.connection.on("error", (error) => {
    console.error("⚠ MongoDB error:", error);
  });
};
