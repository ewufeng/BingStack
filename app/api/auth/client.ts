export type AuthMode = "signup" | "login";

type Credentials = { email: string; password: string };
type AuthRequest =
  | { mode: "signup"; credentials: Credentials & { username: string } }
  | { mode: "login"; credentials: Credentials };

export type SessionUser = {
  id: string;
  email: string | undefined;
  username: string;
  created_at: string;
};

const unavailableMessage = "Authentication is unavailable. Try again in a moment.";

export function authEndpoint(action: AuthMode | "session") {
  return `/api/auth/${action}`;
}

export async function submitAuth({ mode, credentials }: AuthRequest) {
  const response = await fetch(authEndpoint(mode), {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  }).catch(() => {
    throw new Error(unavailableMessage);
  });

  if (response.status === (mode === "signup" ? 201 : 200)) {
    return response.json() as Promise<{ emailVerificationRequired?: boolean }>;
  }

  if ([400, 401, 409, 413, 415, 429].includes(response.status)) {
    const body = await response.json().catch(() => null);
    if (typeof body?.error === "string") {
      throw new Error(body.error);
    }
  }

  throw new Error(unavailableMessage);
}

export async function readSession(signal: AbortSignal): Promise<SessionUser | null> {
  const response = await fetch(authEndpoint("session"), {
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Cache-Control": "no-cache" },
    signal,
  });
  if (!response.ok) return null;

  const { user } = await response.json();
  return user;
}

export async function signOut() {
  const response = await fetch(authEndpoint("session"), {
    method: "DELETE",
    credentials: "same-origin",
  });
  if (response.status !== 204) throw new Error("Unable to sign out.");
}
