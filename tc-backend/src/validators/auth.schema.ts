import z from "zod";

const emailSchema = z.string().email("Invalid email format");
const passwordSchema = z.string().min(6, "Password must be at least 6 characters");

export const RegisterSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const LoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const Verify2FASchema = z.object({
  token: z.string().min(1, "2FA token is required"),
});