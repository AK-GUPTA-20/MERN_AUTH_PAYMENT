import express from "express";
import {
  register,
  verifyOTP,
  resendOTP,
  login,
  logout,
  getUser,
  updateProfile,
  updatePreferences,
  changePassword,
  forgotPassword,
  resetPassword,
  deleteAccount,
} from "../controllers/userController.js";
import { isAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

// Public routes (no authentication required)
router.post("/register", register);
router.post("/otp-verification", verifyOTP);
router.post("/resend-otp", resendOTP);
router.post("/login", login);
router.post("/password/forgot", forgotPassword);
router.put("/password/reset/:token", resetPassword);

// Protected routes (authentication required)
router.get("/logout", isAuthenticated, logout);
router.get("/me", isAuthenticated, getUser);
router.put("/update-profile", isAuthenticated, updateProfile);
router.put("/update-preferences", isAuthenticated, updatePreferences);
router.put("/change-password", isAuthenticated, changePassword);
router.delete("/delete-account", isAuthenticated, deleteAccount);

export default router;