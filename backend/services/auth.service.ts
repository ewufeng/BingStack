import { randomBytes } from "node:crypto";
import { argon2id, hash, verify } from "argon2";
import { createUser, getUserByEmail, type PublicUser } from "../models/user.js";

export interface LoginInput {
    email: string;
    password: string;
}

export interface SignupInput extends LoginInput {
    username: string;
}

// Missing accounts still perform Argon2id verification with the signup parameters.
const dummyPasswordHash = await hash(randomBytes(32), { type: argon2id });

export async function signUp({ email, username, password }: SignupInput) {
    const passwordHash = await hash(password, { type: argon2id });
    return createUser(email, username, passwordHash);
}

export async function signIn({ email, password }: LoginInput): Promise<PublicUser | null> {
    const user = await getUserByEmail(email);
    const validPassword = await verify(user?.hashedPassword ?? dummyPasswordHash, password);
    if (!user?.hashedPassword || !validPassword) {
        return null;
    }

    return { id: user.id, username: user.username, created_at: user.created_at };
}
