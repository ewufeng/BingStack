import type { CookieOptions, Request, Response } from "express";
import { sessionDurationMs } from "../services/session.service.js";

const secure = process.env.NODE_ENV === "production";
const cookieName = secure ? "__Host-course_stack_session" : "course_stack_session";
const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
};

export function setSessionCookie(res: Response, token: string) {
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionDurationMs });
}

export function clearSessionCookie(res: Response) {
    res.clearCookie(cookieName, cookieOptions);
}

export function readSessionCookie(req: Request) {
    const prefix = `${cookieName}=`;
    const matches = (req.headers.cookie ?? "").split(";")
        .map(cookie => cookie.trim())
        .filter(cookie => cookie.startsWith(prefix));
    if (matches.length !== 1) {
        return undefined;
    }
    const token = matches[0].slice(prefix.length);
    return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined;
}
