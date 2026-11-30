import pool from "../config/db.js";

export interface User {
    id: number;
    email: string;
    username: string;
    created_at: Date;
}

export interface UserWithHashedPassword extends User {
    hashedPassword: string | null;
}

export type PublicUser = Pick<User, "id" | "username" | "created_at">;

export async function createUserTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
        id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        username VARCHAR(50) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        -- Legacy accounts have no password hashes. Preserve their IDs and data.
        ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
    `)
}

export async function createUser(email: string, username: string, hashedPassword: string): Promise<PublicUser | null> {
    const { rows } = await pool.query<PublicUser>(`
        INSERT INTO users (email, username, password_hash)
        VALUES ($1, $2, $3)
        ON CONFLICT DO NOTHING
        RETURNING id, username, created_at
    `, [email, username, hashedPassword]);

    return rows[0] ?? null;
}

export async function getUserByEmail(email:string) {
    const {rows} = await pool.query<UserWithHashedPassword>(`
        SELECT id, email, username, created_at, password_hash AS "hashedPassword"
        FROM users WHERE email = $1`,
        [email]
    )

    return rows[0] ?? null
}
