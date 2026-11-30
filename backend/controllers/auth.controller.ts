import type { ErrorRequestHandler, RequestHandler } from "express";
import { loginRetryAfter } from "../middlewares/login-throttle.js";
import { clearSessionCookie, readSessionCookie, setSessionCookie } from "../middlewares/session-cookie.js";
import { signIn, signUp } from "../services/auth.service.js";
import { endSession, findSessionUser, startSession } from "../services/session.service.js";

function normalizeEmail(value: unknown) {
    if (typeof value !== "string") {
        return null;
    }
    const email = value.trim().toLowerCase();
    return email.length <= 255 && /^[^\s@\0]+@[^\s@\0]+\.[^\s@\0]+$/u.test(email) ? email : null;
}

export const signup: RequestHandler = async (req, res) => {
    const { email, username, password } = req.body ?? {};
    const normalizedEmail = normalizeEmail(email);
    const trimmedUsername = typeof username === "string" ? username.trim() : "";
    const usernameLength = Array.from(trimmedUsername).length;
    const passwordLength = typeof password === "string" ? Array.from(password).length : 0;

    if (!normalizedEmail) {
        res.status(400).json({ error: "Enter a valid email address." });
        return;
    }

    if (usernameLength < 2 || usernameLength > 50 || trimmedUsername.includes("\0")) {
        res.status(400).json({ error: "Username must contain 2 to 50 characters and no null characters." });
        return;
    }

    if (typeof password !== "string" || passwordLength < 8 || passwordLength > 128) {
        res.status(400).json({ error: "Password must be 8 to 128 characters." });
        return;
    }

    const user = await signUp({ email: normalizedEmail, username: trimmedUsername, password });
    if (!user) {
        res.status(409).json({ error: "Email or username is already in use." });
        return;
    }

    res.status(201).json({ user });
};

export const login: RequestHandler = async (req, res) => {
    const { email, password } = req.body ?? {};
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || typeof password !== "string" || !password || Array.from(password).length > 128) {
        res.status(400).json({ error: "Enter a valid email address and password." });
        return;
    }

    const retryAfter = loginRetryAfter(req.ip ?? req.socket.remoteAddress ?? "unknown", normalizedEmail);
    if (retryAfter) {
        res.set("Retry-After", String(retryAfter));
        res.status(429).json({ error: "Too many sign-in attempts. Try again later." });
        return;
    }

    const user = await signIn({ email: normalizedEmail, password });
    if (!user) {
        res.status(401).json({ error: "Invalid email or password." });
        return;
    }

    const token = await startSession(user.id, readSessionCookie(req));
    setSessionCookie(res, token);
    res.status(200).json({ user });
};

export const getSession: RequestHandler = async (req, res) => {
    const user = await findSessionUser(readSessionCookie(req));
    res.status(200).json({ user });
};

export const logout: RequestHandler = async (req, res) => {
    await endSession(readSessionCookie(req));
    clearSessionCookie(res);
    res.status(204).end();
};

export function authErrorHandler(requestName: "signup" | "login" | "session", failureMessage: string): ErrorRequestHandler {
    return (error, _req, res, _next) => {
        const label = requestName[0].toUpperCase() + requestName.slice(1);
        switch (error.status) {
            case 400:
                res.status(400).json({ error: `Send a valid JSON ${requestName} request.` });
                break;
            case 413:
                res.status(413).json({ error: `${label} request is too large.` });
                break;
            case 415:
                res.status(415).json({ error: `${label} request encoding is unsupported.` });
                break;
            default:
                res.status(500).json({ error: failureMessage });
        }
    };
}
