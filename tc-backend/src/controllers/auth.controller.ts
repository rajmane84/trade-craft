import User from "../models/user.model.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";
import speakeasy from "speakeasy";
import type { Request, Response } from "express";
import { sendResponse } from "../utils/send-response.js";
import { asyncHandler } from "../utils/async-handler.js";
import { RegisterSchema, LoginSchema, Verify2FASchema } from "../validators/auth.schema";
import { formatZodError } from "../utils/format-error.js";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = RegisterSchema.safeParse(req.body);

  if(!result.success) {
    const errors = formatZodError(result.error)
    return sendResponse(res, 400, JSON.stringify(errors), null, "ValidationError")
  }

  const {email, password} = result.data;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return sendResponse(res, 409, "Email already registered", null, "ConflictError");
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({ email, passwordHash });

  return sendResponse(res, 201, "Registered successfully", { userId: user._id });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = LoginSchema.safeParse(req.body);

  if(!result.success) {
    const errors = formatZodError(result.error)
    return sendResponse(res, 400, JSON.stringify(errors), null, "ValidationError")
  }

  const {email, password} = result.data;

  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user) {
    return sendResponse(res, 401, "Invalid credentials", null, "AuthError");
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    return sendResponse(res, 401, "Invalid credentials", null, "AuthError");
  }

  // If 2FA is enabled, return 2FA requirement before issuing token
  if (user.twoFAEnabled) {
    return sendResponse(res, 200, "2FA required", { twoFARequired: true, userId: user._id });
  }

  const token = signToken(user);
  return sendResponse(res, 200, "Login successful", { token });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  return sendResponse(res, 200, "Logged out successfully");
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.userId;
  const user = await User.findById(userId).select("-passwordHash -twoFASecret");

  if (!user) {
    return sendResponse(res, 404, "User not found", null, "NotFoundError");
  }

  return sendResponse(res, 200, "User retrieved successfully", { user });
});

export const enable2FA = asyncHandler(async (req: Request, res: Response) => {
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
});

export const verify2FA = asyncHandler(async (req: Request, res: Response) => {
  const { token } = Verify2FASchema.parse(req.body);

  const userId = req.user!.userId;
  const user = await User.findById(userId).select("+twoFASecret");

  if (!user || !user.twoFASecret) {
    return sendResponse(res, 400, "2FA is not enabled for this account", null, "ValidationError");
  }

  const verified = speakeasy.totp.verify({
    secret: user.twoFASecret,
    encoding: "base32",
    token,
    window: 1, 
  });

  if (!verified) {
    return sendResponse(res, 401, "Invalid 2FA token", null, "AuthError");
  }

  const jwtToken = signToken(user);
  return sendResponse(res, 200, "2FA verified successfully", { token: jwtToken });
});