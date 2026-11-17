import pool from "../config/db";

export interface User {
    id: number;
    email: string;
    username: string;
    created_at: Date;
}

export interface UserWithHashedPassword extends User {
    hashedPassword: string;
}

export async function createUserTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
        id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        username VARCHAR(50) NOT NULL UNIQUE,
        created_at TIMESTAMPZ NOT NULL DEFAULT NOW()
        )`)
}

export async function createUser(email: string, username: string, hashedPassword: string): Promise<number> {
    const {rows} = await pool.query(`
        INSERT INTO users (email, username, hashedPassword) VALUES($1, $2, $3) RETURNING id`,
    [email, username])

    return rows[0].id
}

export async function getUserByEmail(email:string) {
    const {rows} = await pool.query<UserWithHashedPassword>(`
        SELECT * FROM users WHERE email = $1`,
        [email]
    )

    return rows[0] ?? null
}