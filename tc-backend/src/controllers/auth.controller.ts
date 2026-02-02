import User from "../models/user.model.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";
import speakeasy from "speakeasy";
import type { Request, Response } from "express";
import validator from "validator";
import { sendResponse } from "../utils/send-response.js";

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, 400, "Email and password are required", null, "ValidationError");
    }

    if (!validator.isEmail(email)) {
      return sendResponse(res, 400, "Invalid email format", null, "ValidationError");
    }

    if (password.length < 6) {
      return sendResponse(res, 400, "Password must be at least 6 characters", null, "ValidationError");
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendResponse(res, 409, "Email already registered", null, "ConflictError");
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({ email, passwordHash });

    return sendResponse(res, 201, "Registered successfully", { userId: user._id });
  } catch (err) {
    console.error(err);
    return sendResponse(res, 500, "Server error", null, err);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendResponse(res, 400, "Email and password are required", null, "ValidationError");
    }

    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user) {
      return sendResponse(res, 401, "Invalid credentials", null, "AuthError");
    }

    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      return sendResponse(res, 401, "Invalid credentials", null, "AuthError");
    }

    // If 2FA is enabled, require it first
    if (user.twoFAEnabled) {
      return sendResponse(res, 200, "2FA required", { twoFARequired: true, userId: user._id });
    }

    const token = signToken(user);
    return sendResponse(res, 200, "Login successful", { token });
  } catch (err) {
    console.error(err);
    return sendResponse(res, 500, "Server error", null, err);
  }
};

export const logout = async (req: Request, res: Response) => {
  return sendResponse(res, 200, "Logged out successfully");
};

export const me = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const user = await User.findById(userId).select("-passwordHash -twoFASecret");

    if (!user) {
      return sendResponse(res, 404, "User not found", null, "NotFoundError");
    }

    return sendResponse(res, 200, "User retrieved successfully", { user });
  } catch (err) {
    console.error(err);
    return sendResponse(res, 500, "Server error", null, err);
  }
};

export const enable2FA = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;

    const secret = speakeasy.generateSecret({ length: 20 });
    const user = await User.findByIdAndUpdate(
      userId,
      { twoFASecret: secret.base32, twoFAEnabled: true },
      { new: true }
    );

    if (!user) {
      return sendResponse(res, 404, "User not found", null, "NotFoundError");
    }

    return sendResponse(res, 200, "2FA enabled successfully", { otpauth_url: secret.otpauth_url });
  } catch (err) {
    console.error(err);
    return sendResponse(res, 500, "Server error", null, err);
  }
};

export const verify2FA = async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    if (!token) return sendResponse(res, 400, "2FA token is required", null, "ValidationError");

    const userId = req.user!.userId;
    const user = await User.findById(userId).select("+twoFASecret");

    if (!user) {
      return sendResponse(res, 404, "User not found", null, "NotFoundError");
    }

    if (!user.twoFASecret) {
      return sendResponse(res, 400, "2FA is not enabled for this account", null, "ValidationError");
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFASecret,
      encoding: "base32",
      token,
      window: 1, // allow 30s before or after
    });

    if (!verified) {
      return sendResponse(res, 401, "Invalid 2FA token", null, "AuthError");
    }

    // Optional: generate JWT after successful 2FA
    const jwtToken = signToken(user);
    return sendResponse(res, 200, "2FA verified successfully", { token: jwtToken });
  } catch (err) {
    console.error(err);
    return sendResponse(res, 500, "Server error", null, err);
  }
};
