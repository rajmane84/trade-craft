import { Router } from "express";
import validateUser from "../middleware/auth.middleware";
import { register, login, logout, me, enable2FA, verify2FA } from "../controllers/auth.controller";

const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/logout", validateUser, logout);
authRouter.get("/me", validateUser, me);

// 2 factor authentication
authRouter.post("/2fa/enable", validateUser, enable2FA);
authRouter.post("/2fa/verify", validateUser, verify2FA);

export default authRouter