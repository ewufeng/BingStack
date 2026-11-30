import pool from "../config/db.js";
import type { PublicUser } from "./user.js";

export async function createSessionsTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash BYTEA PRIMARY KEY,
            user_id INT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
            expires_at TIMESTAMPTZ NOT NULL
        );
        CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);
        CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
    `);
}

export async function createSession(
    tokenHash: Buffer,
    userId: number,
    durationMs: number,
    previousTokenHash: Buffer | null,
) {
    await pool.query(`
        WITH removed_sessions AS (
            DELETE FROM sessions WHERE expires_at <= NOW() OR token_hash = $4
        )
        INSERT INTO sessions (token_hash, user_id, expires_at)
        VALUES ($1, $2, NOW() + $3::integer * INTERVAL '1 millisecond')
    `, [tokenHash, userId, durationMs, previousTokenHash]);
}

export async function getSessionUser(tokenHash: Buffer): Promise<PublicUser | null> {
    const { rows } = await pool.query<PublicUser>(`
        SELECT users.id, users.username, users.created_at
        FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = $1 AND sessions.expires_at > NOW()
    `, [tokenHash]);
    return rows[0] ?? null;
}

export async function deleteSession(tokenHash: Buffer) {
    await pool.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
}
