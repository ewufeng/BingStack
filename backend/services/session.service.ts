import { createHash, randomBytes } from "node:crypto";
import { createSession, deleteSession, getSessionUser } from "../models/session.js";

export const sessionDurationMs = 24 * 60 * 60 * 1000;

function hashToken(token: string) {
    return createHash("sha256").update(token).digest();
}

export async function startSession(userId: number, previousToken?: string) {
    const token = randomBytes(32).toString("base64url");
    const previousTokenHash = previousToken ? hashToken(previousToken) : null;
    await createSession(hashToken(token), userId, sessionDurationMs, previousTokenHash);
    return token;
}

export async function findSessionUser(token?: string) {
    return token ? getSessionUser(hashToken(token)) : null;
}

export async function endSession(token?: string) {
    if (token) await deleteSession(hashToken(token));
}
