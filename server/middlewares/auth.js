import { catchAsyncError } from "./catchAsyncError.js";
import ErrorHandler from "./error.js";
import jwt from "jsonwebtoken";
import { User } from "../models/userModel.js";

// Middleware to check if user is authenticated
export const isAuthenticated = catchAsyncError(async (req, res, next) => {
  const { token } = req.cookies;

  if (!token) {
    return next(
      new ErrorHandler("Please login to access this resource.", 401)
    );
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    
    // Find user and exclude password
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return next(
        new ErrorHandler("User not found. Please login again.", 401)
      );
    }

    if (!req.user.accountVerified) {
      return next(
        new ErrorHandler("Account not verified. Please verify your account.", 401)
      );
    }

    next();
  } catch (error) {
    return next(new ErrorHandler("Invalid or expired token. Please login again.", 401));
  }
});

// Middleware to check if user has admin role
export const isAdmin = catchAsyncError(async (req, res, next) => {
  if (req.user.role !== "admin") {
    return next(
      new ErrorHandler(
        "Access denied. Admin privileges required.",
        403
      )
    );
  }
  next();
});