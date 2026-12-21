import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";
import { createHash } from "node:crypto";

const WINDOW_SECONDS = 15 * 60;
const LIMIT = 15;
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{2,24}$/;

// rate limiter
async function consumeAuthAttempt(request: Request, action: string, email: string) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim() ?? "unknown";
  const key = createHash("sha256").update(`${action}:${forwardedFor}:${email.trim().toLowerCase()}`).digest("hex");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("consume_auth_rate_limit", {
    p_key: key,
    p_limit: LIMIT,
    p_window_seconds: WINDOW_SECONDS,
  });
  if (error) {
    console.error("Auth rate limit RPC failed:", error.message, error.code);
    return "unavailable" as const;
  }
  return data === true ? "allowed" as const : "limited" as const;
}

// sign up
export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (action !== "login" && action !== "signup") return NextResponse.json({ error: "Not found" }, { status: 404 });
  let body: { email?: unknown; password?: unknown; username?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    // Count malformed submissions too, using an empty email bucket.
  }
  const email = typeof body.email === "string" ? body.email : "";
  const attempt = await consumeAuthAttempt(request, action, email);
  if (attempt === "limited") {
    return NextResponse.json(
      { error: "Too many attempts. Try again in 15 minutes." },
      { status: 429, headers: { "Retry-After": String(WINDOW_SECONDS) } },
    );
  }
  if (attempt === "unavailable") {
    return NextResponse.json({ error: "Authentication is temporarily unavailable." }, { status: 503 });
  }
  if (!email || typeof body.password !== "string") {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }
  if (typeof body.email !== "string" || typeof body.password !== "string") return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  const username = typeof body.username === "string" ? body.username.trim() : "";
  if (action === "signup" && !USERNAME_PATTERN.test(username)) {
    return NextResponse.json({ error: "Username must be 2–24 characters and contain only letters, numbers, and underscores." }, { status: 400 });
  }

  const supabase = await createClient();
  const result = action === "login"
    ? await supabase.auth.signInWithPassword({ email: body.email, password: body.password })
    : await supabase.auth.signUp({
        email: body.email,
        password: body.password,
        options: {
          data: {
            username,
            display_name: username,
          },
        },
      });
  if (result.error) {
    console.error("Supabase auth request failed:", {
      action,
      code: result.error.code,
      status: result.error.status,
      message: result.error.message,
    });
    const status = result.error.status && result.error.status >= 500
      ? 503
      : action === "login"
        ? 401
        : 400;
    const message = action === "login"
      ? "Invalid email or password."
      : "Unable to create account. Check your details and try again.";
    return NextResponse.json({ error: message }, { status });
  }
  const user = result.data.user;
  return NextResponse.json({
    user: user
      ? {
          id: user.id,
          email: user.email,
          username: user.user_metadata.username ?? "",
          created_at: user.created_at,
        }
      : null,
    emailVerificationRequired: action === "signup" && !result.data.session,
  }, { status: action === "signup" ? 201 : 200 });
}

// sign in
export async function GET(_request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (action !== "session") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { data: { user }, error } = await (await createClient()).auth.getUser();
  if (error || !user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: {
    id: user.id,
    email: user.email,
    username: user.user_metadata.username ?? "",
    created_at: user.created_at,
  } });
  }

  // sign out
export async function DELETE(_request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  if (action !== "session") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { error } = await (await createClient()).auth.signOut();
  return error ? NextResponse.json({ error: "Unable to sign out." }, { status: 500 }) : new NextResponse(null, { status: 204 });
}
