import { json, Router } from "express";
import { authErrorHandler, getSession, login, logout, signup } from "../controllers/auth.controller.js";

const authRouter = Router();
const parseAuthJson = json({ limit: "8kb" });

authRouter.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

authRouter.post("/signup", parseAuthJson, signup, authErrorHandler("signup", "Unable to create account."));
authRouter.post("/login", parseAuthJson, login, authErrorHandler("login", "Unable to sign in."));
authRouter.get("/session", getSession, authErrorHandler("session", "Unable to read session."));
authRouter.delete("/session", logout, authErrorHandler("session", "Unable to sign out."));

export default authRouter;
