import jwt from "jsonwebtoken";

export const signToken = (user: any) =>
  jwt.sign(
    { _id: user._id },
    process.env.JWT_SECRET!,
    { expiresIn: "24h" }
  );
