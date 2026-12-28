import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import type { AuthRouteContext, AuthUserRecord } from "../../../../lib/types";
import { createClient } from "../../../../lib/supabase/server";
import { createAdminClient } from "../../../../lib/supabase/admin";

const WINDOW_SECONDS = 15 * 60;
const IP_LIMIT = 50;
const EMAIL_LIMIT = 30;
const USERNAME_PATTERN = /^[a-zA-Z0-9_]{2,24}$/;

function fail(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error }, { status, headers });
}

async function consume(bucket: string, limit: number) {
  const supabaseAdmin = createAdminClient();
  const { data, error } = await supabaseAdmin.rpc("consume_auth_rate_limit", {
    p_key: createHash("sha256").update(bucket).digest("hex"),
    p_limit: limit,
    p_window_seconds: WINDOW_SECONDS,
  });
  if (error) throw new Error(`Rate limit RPC failed: ${error.message}`);
  return data === true;
}

async function isAllowed(request: Request, action: string, email: string) {
  const ip = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim() || "unknown";
  if (!(await consume(`${action}:ip:${ip}`, IP_LIMIT))) return false;
  return !email || consume(`${action}:email:${email}`, EMAIL_LIMIT);
}

async function toUser(user: AuthUserRecord) {
  const { id, email, created_at } = user;
  try {
    const { data } = await createAdminClient().from("profiles").select("username").eq("id", id).maybeSingle();
    return { id, email, created_at, username: data?.username ?? "" };
  } catch {
    return { id, email, created_at, username: "" };
  }
}

// login and signup
export async function POST(request: Request, context: AuthRouteContext) {
  const { action } = await context.params;
  if (action !== "login" && action !== "signup") return fail("Not found", 404);

  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return fail("Unsupported content type.", 415);

  const body = (await request.json().catch(() => null)) ?? {};
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const username = typeof body.username === "string" ? body.username.trim() : "";

  try {
    if (!(await isAllowed(request, action, email))) {
      return fail("Too many attempts. Try again in 15 minutes.", 429, {
        "Retry-After": String(WINDOW_SECONDS),
      });
    }
  } catch (error) {
    console.error(error);
    return fail("Authentication is temporarily unavailable.", 503);
  }

  if (!email || !password) return fail("Email and password are required.", 400);
  if (action === "signup" && !/^[^\s@]+@binghamton\.edu$/i.test(email)) {
    return fail("Use your @binghamton.edu email address.", 400);
  }
  if (action === "signup" && (password.length < 8 || password.length > 128 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password))) {
    return fail("Password must be 8–128 characters and include a letter and a number.", 400);
  }
  if (action === "signup" && !USERNAME_PATTERN.test(username)) {
    return fail("Username must be 2–24 characters: letters, numbers, and underscores.", 400);
  }

  const supabase = await createClient();
  const { data, error } = action === "login"
    ? await supabase.auth.signInWithPassword({ email, password })
    : await supabase.auth.signUp({
        email,
        password,
        options: { data: { username, display_name: username } },
      });

  if (error) {
    console.error("Supabase auth failed:", { action, code: error.code, status: error.status });
    if (error.status === 429) return fail("Too many attempts. Try again later.", 429);
    if (error.status && error.status >= 500) return fail("Authentication is temporarily unavailable.", 503);
    return action === "login"
      ? fail("Invalid email or password.", 401)
      : fail("Unable to create account. Check your details and try again.", 400);
  }

  return NextResponse.json(
    {
      user: data.user ? await toUser(data.user) : null,
      emailVerificationRequired: action === "signup" && !data.session,
    },
    { status: action === "signup" ? 201 : 200 },
  );
}

// current session
export async function GET(_request: Request, context: AuthRouteContext) {
  const { action } = await context.params;
  if (action !== "session") return fail("Not found", 404);
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user: await toUser(user) });
}

// sign out this device
export async function DELETE(_request: Request, context: AuthRouteContext) {
  const { action } = await context.params;
  if (action !== "session") return fail("Not found", 404);
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  return error ? fail("Unable to sign out.", 500) : new NextResponse(null, { status: 204 });
}
