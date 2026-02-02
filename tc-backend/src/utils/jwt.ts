import jwt from "jsonwebtoken";

export const signToken = (user: any) =>
  jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET!,
    { expiresIn: "24h" }
  );
