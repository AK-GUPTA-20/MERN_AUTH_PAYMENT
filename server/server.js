import { app } from "./app.js";
import { connection } from "./database/dbConnection.js";

const PORT = process.env.PORT || 4000;

// Connect to MongoDB once before starting the server
connection()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("⚠ Failed to connect to MongoDB:", err);
    process.exit(1);
  });

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error("⚠ Unhandled Promise Rejection:", err);
  console.log("⚠ Shutting down server...");
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("⚠ Uncaught Exception:", err);
  console.log("⚠ Shutting down server...");
  process.exit(1);
});
