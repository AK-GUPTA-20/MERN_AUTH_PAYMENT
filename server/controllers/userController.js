import ErrorHandler from "../middlewares/error.js";
import { catchAsyncError } from "../middlewares/catchAsyncError.js";
import { User } from "../models/userModel.js";
import { sendEmail } from "../utils/sendEmail.js";
import { sendToken } from "../utils/sendToken.js";
import crypto from "crypto";
import { generateEmailTemplate } from "../utils/generateEmailTemplate.js";

// Helper function to validate phone number
const validatePhoneNumber = (phone) => {
  const phoneRegex = /^\+91[6789]\d{9}$/;
  return phoneRegex.test(phone);
};

//* Helper function to send verification code
const sendVerificationCode = async (
  verificationMethod,
  verificationCode,
  name,
  email,
  res
) => {
  try {
    if (verificationMethod === "email") {
      const message = generateEmailTemplate(verificationCode);
      await sendEmail({ email, subject: "Your Verification Code", message });
      return res.status(200).json({
        success: true,
        message: `Verification email successfully sent to ${email}`,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid verification method.",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to send verification code. Please try again.",
    });
  }
};

//* Register new user
export const register = catchAsyncError(async (req, res, next) => {
  const {
    name,
    email,
    phone,
    password,
    verificationMethod,
    avatar,
    bio,
    preferences,
  } = req.body;

  // Validate required fields
  if (!name || !email || !phone || !password || !verificationMethod) {
    return next(new ErrorHandler("All fields are required.", 400));
  }

  // Validate phone number
  if (!validatePhoneNumber(phone)) {
    return next(
      new ErrorHandler(
        "Invalid phone number. Must be in format: +91XXXXXXXXXX",
        400
      )
    );
  }

  // Check if phone verification is requested
  if (verificationMethod === "phone") {
    return res.status(400).json({
      success: false,
      message: "Phone verification is currently unavailable. Please use email verification.",
    });
  }

  // Check for existing verified user
  const existingUser = await User.findOne({
    $or: [
      { email, accountVerified: true },
      { phone, accountVerified: true },
    ],
  });

  if (existingUser) {
    return next(
      new ErrorHandler("Phone number or Email is already registered.", 400)
    );
  }

  // Check registration attempts
  const registrationAttempts = await User.find({
    $or: [
      { phone, accountVerified: false },
      { email, accountVerified: false },
    ],
  });

  if (registrationAttempts.length >= 3) {
    return next(
      new ErrorHandler(
        "Maximum registration attempts (3) exceeded. Please try again after an hour.",
        429
      )
    );
  }

  // Create user data object
  const userData = {
    name,
    email,
    phone,
    password,
    ...(avatar && { avatar }),
    ...(bio && { bio }),
    ...(preferences && { preferences }),
  };

  // Create user
  const user = await User.create(userData);

  // Generate and save verification code
  const verificationCode = user.generateVerificationCode();
  await user.save({ validateModifiedOnly: true });

  // Send verification code
  await sendVerificationCode(
    verificationMethod,
    verificationCode,
    name,
    email,
    res
  );
});

//* Verify OTP
export const verifyOTP = catchAsyncError(async (req, res, next) => {
  const { email, otp, phone } = req.body;

  // Block phone verification attempts
  if (phone) {
    return res.status(400).json({
      success: false,
      message: "Phone verification is currently unavailable.",
    });
  }

  // Validate required fields
  if (!email || !otp) {
    return next(new ErrorHandler("Email and OTP are required.", 400));
  }

  // Validate OTP format (must be 5 digits)
  const otpNumber = Number(otp);
  if (isNaN(otpNumber) || otp.toString().length !== 5) {
    return next(new ErrorHandler("OTP must be a 5-digit number.", 400));
  }

  // Find all unverified users with this email (include verificationCode and verificationCodeExpire)
  const userEntries = await User.find({
    email,
    accountVerified: false,
  })
    .select("+verificationCode +verificationCodeExpire")
    .sort({ createdAt: -1 });

  if (!userEntries || userEntries.length === 0) {
    return next(
      new ErrorHandler("No pending verification found for this email.", 404)
    );
  }

  // Get the most recent registration attempt
  const user = userEntries[0];

  // Cleanup duplicate unverified attempts
  if (userEntries.length > 1) {
    await User.deleteMany({
      _id: { $ne: user._id },
      email,
      accountVerified: false,
    });
  }

  // Check if verification code exists
  if (!user.verificationCode || !user.verificationCodeExpire) {
    return next(
      new ErrorHandler("Verification code not found. Please register again.", 400)
    );
  }

  // Check OTP expiration first
  const currentTime = Date.now();
  const verificationCodeExpire = new Date(user.verificationCodeExpire).getTime();

  if (currentTime > verificationCodeExpire) {
    // Delete expired unverified user
    await User.findByIdAndDelete(user._id);
    return next(
      new ErrorHandler(
        "OTP has expired. Please register again to receive a new verification code.",
        400
      )
    );
  }

  // Verify OTP
  if (user.verificationCode !== otpNumber) {
    return next(new ErrorHandler("Invalid OTP. Please check and try again.", 400));
  }

  // Mark account as verified
  user.accountVerified = true;
  user.verificationCode = undefined;
  user.verificationCodeExpire = undefined;
  user.lastLogin = new Date();
  await user.save({ validateModifiedOnly: true });

  sendToken(user, 200, "Account verified successfully.", res);
});

//* Resend OTP
export const resendOTP = catchAsyncError(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new ErrorHandler("Email is required.", 400));
  }

  // Find unverified user
  const user = await User.findOne({
    email,
    accountVerified: false,
  }).sort({ createdAt: -1 });

  if (!user) {
    return next(
      new ErrorHandler("No pending verification found for this email.", 404)
    );
  }

  // Generate new verification code
  const verificationCode = user.generateVerificationCode();
  await user.save({ validateModifiedOnly: true });

  // Send new verification code
  const message = generateEmailTemplate(verificationCode);
  await sendEmail({ email, subject: "Your New Verification Code", message });

  res.status(200).json({
    success: true,
    message: `New verification code sent to ${email}`,
  });
});

//* Login user
export const login = catchAsyncError(async (req, res, next) => {
  const { email, password } = req.body;

  // Validate required fields
  if (!email || !password) {
    return next(new ErrorHandler("Email and password are required.", 400));
  }

  // Check for unverified account
  const unverifiedUser = await User.findOne({
    email,
    accountVerified: false,
  });

  if (unverifiedUser) {
    return next(
      new ErrorHandler(
        "Account not verified. Please verify your account before logging in.",
        401
      )
    );
  }

  // Find verified user with password
  const user = await User.findOne({
    email,
    accountVerified: true,
  }).select("+password");

  if (!user) {
    return next(new ErrorHandler("Invalid email or password.", 401));
  }

  // Verify password
  const isPasswordMatched = await user.comparePassword(password);

  if (!isPasswordMatched) {
    return next(new ErrorHandler("Invalid email or password.", 401));
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save({ validateModifiedOnly: true });

  sendToken(user, 200, "Login successful.", res);
});

//* Logout user
export const logout = catchAsyncError(async (req, res, next) => {
  res
    .status(200)
    .cookie("token", "", {
      expires: new Date(Date.now()),
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    })
    .json({
      success: true,
      message: "Logged out successfully.",
    });
});

//* Get current user profile
export const getUser = catchAsyncError(async (req, res, next) => {
  const user = req.user;

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  res.status(200).json({
    success: true,
    user,
  });
});

//* Update user profile
export const updateProfile = catchAsyncError(async (req, res, next) => {
  const { name, avatar, bio, phone } = req.body;

  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  // Validate phone if provided
  if (phone && phone !== user.phone) {
    if (!validatePhoneNumber(phone)) {
      return next(
        new ErrorHandler(
          "Invalid phone number. Must be in format: +91XXXXXXXXXX",
          400
        )
      );
    }

    // Check if phone is already used
    const existingUser = await User.findOne({
      phone,
      accountVerified: true,
      _id: { $ne: user._id },
    });

    if (existingUser) {
      return next(new ErrorHandler("Phone number is already in use.", 400));
    }
  }

  // Update fields
  if (name) user.name = name;
  if (avatar) user.avatar = avatar;
  if (bio !== undefined) user.bio = bio;
  if (phone) user.phone = phone;

  await user.save({ validateModifiedOnly: true });

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user,
  });
});

//* Update user preferences
export const updatePreferences = catchAsyncError(async (req, res, next) => {
  const { theme, defaultView, notifications } = req.body;

  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  // Update preferences
  if (theme) user.preferences.theme = theme;
  if (defaultView) user.preferences.defaultView = defaultView;
  if (notifications) {
    if (notifications.email !== undefined) {
      user.preferences.notifications.email = notifications.email;
    }
    if (notifications.push !== undefined) {
      user.preferences.notifications.push = notifications.push;
    }
  }

  await user.save({ validateModifiedOnly: true });

  res.status(200).json({
    success: true,
    message: "Preferences updated successfully.",
    preferences: user.preferences,
  });
});

//* Change password (authenticated)
export const changePassword = catchAsyncError(async (req, res, next) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return next(new ErrorHandler("All password fields are required.", 400));
  }

  if (newPassword !== confirmPassword) {
    return next(
      new ErrorHandler("New password and confirm password do not match.", 400)
    );
  }

  if (newPassword.length < 8 || newPassword.length > 32) {
    return next(
      new ErrorHandler("Password must be between 8 and 32 characters.", 400)
    );
  }

  const user = await User.findById(req.user.id).select("+password");

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  // Verify current password
  const isPasswordMatched = await user.comparePassword(currentPassword);

  if (!isPasswordMatched) {
    return next(new ErrorHandler("Current password is incorrect.", 401));
  }

  // Update password
  user.password = newPassword;
  await user.save();

  sendToken(user, 200, "Password changed successfully.", res);
});

//* Forgot password
export const forgotPassword = catchAsyncError(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new ErrorHandler("Email is required.", 400));
  }

  const user = await User.findOne({
    email,
    accountVerified: true,
  });

  if (!user) {
    return next(new ErrorHandler("No user found with this email.", 404));
  }

  // Generate reset token
  const resetToken = user.generateResetPasswordToken();
  await user.save({ validateBeforeSave: false });

  // Create reset URL
  const resetPasswordUrl = `${process.env.FRONTEND_URL}/password/reset/${resetToken}`;

  const message = `You requested a password reset. Please click the link below to reset your password:\n\n${resetPasswordUrl}\n\nThis link will expire in 15 minutes.\n\nIf you did not request this, please ignore this email.`;

  try {
    await sendEmail({
      email: user.email,
      subject: "Password Reset Request",
      message,
    });

    res.status(200).json({
      success: true,
      message: `Password reset email sent to ${user.email}`,
    });
  } catch (error) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });

    return next(
      new ErrorHandler("Failed to send password reset email. Please try again.", 500)
    );
  }
});

//* Reset password
export const resetPassword = catchAsyncError(async (req, res, next) => {
  const { token } = req.params;
  const { password, confirmPassword } = req.body;

  if (!password || !confirmPassword) {
    return next(new ErrorHandler("Password and confirm password are required.", 400));
  }

  if (password !== confirmPassword) {
    return next(
      new ErrorHandler("Password and confirm password do not match.", 400)
    );
  }

  if (password.length < 8 || password.length > 32) {
    return next(
      new ErrorHandler("Password must be between 8 and 32 characters.", 400)
    );
  }

  // Hash token
  const resetPasswordToken = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  // Find user with valid token
  const user = await User.findOne({
    resetPasswordToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return next(
      new ErrorHandler("Password reset token is invalid or has expired.", 400)
    );
  }

  // Update password
  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  sendToken(user, 200, "Password reset successfully.", res);
});

//* Delete account (authenticated)
export const deleteAccount = catchAsyncError(async (req, res, next) => {
  const { password } = req.body;

  if (!password) {
    return next(new ErrorHandler("Password is required to delete account.", 400));
  }

  const user = await User.findById(req.user.id).select("+password");

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  // Verify password
  const isPasswordMatched = await user.comparePassword(password);

  if (!isPasswordMatched) {
    return next(new ErrorHandler("Incorrect password.", 401));
  }

  // Delete user
  await User.findByIdAndDelete(req.user.id);

  res
    .status(200)
    .cookie("token", "", {
      expires: new Date(Date.now()),
      httpOnly: true,
    })
    .json({
      success: true,
      message: "Account deleted successfully.",
    });
});