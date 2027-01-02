import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../../lib/supabase/server";
import { createAdminClient } from "../../../../lib/supabase/admin";

const WINDOW_SECONDS = 15 * 60;
const USER_LIMIT = 5;
const IP_LIMIT = 20;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

function fail(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error }, { status, headers });
}

function hasSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  const protocol = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.slice(0, -1);
  return origin === `${protocol}://${host}`;
}

function passwordsMatch(left: string, right: string) {
  const leftBytes = Buffer.from(left, "utf8");
  const rightBytes = Buffer.from(right, "utf8");
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

async function consume(bucket: string, limit: number) {
  const { data, error } = await createAdminClient().rpc("consume_auth_rate_limit", {
    p_key: createHash("sha256").update(bucket).digest("hex"),
    p_limit: limit,
    p_window_seconds: WINDOW_SECONDS,
  });
  if (error) throw new Error("Password change rate limit unavailable.");
  return data === true;
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) return fail("Unable to change password.", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return fail("Unable to change password.", 415);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user?.email) return fail("Please log in to change your password.", 401);

  const ip = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim() || "unknown";
  try {
    const allowedForUser = await consume(`password:user:${user.id}`, USER_LIMIT);
    const allowedForIp = await consume(`password:ip:${ip}`, IP_LIMIT);
    if (!allowedForUser || !allowedForIp) {
      return fail("Too many attempts. Try again in 15 minutes.", 429, {
        "Retry-After": String(WINDOW_SECONDS),
      });
    }
  } catch {
    return fail("Password changes are temporarily unavailable.", 503);
  }

  const body = await request.json().catch(() => null);
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!currentPassword || !newPassword || !confirmPassword) {
    return fail("Enter your current password and complete all new password fields.", 400);
  }
  if (newPassword.length < PASSWORD_MIN_LENGTH || newPassword.length > PASSWORD_MAX_LENGTH || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return fail("New password must be 8–128 characters and include a letter and a number.", 400);
  }
  if (!passwordsMatch(newPassword, confirmPassword)) {
    return fail("New password and confirmation do not match.", 400);
  }
  if (passwordsMatch(currentPassword, newPassword)) {
    return fail("Choose a new password that differs from your current password.", 400);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return fail("Password changes are temporarily unavailable.", 503);

  // Verify the current credential with a non-persistent client so this check cannot replace the session cookies.
  const verifier = createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error: verificationError } = await verifier.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (verificationError) return fail("Current password is incorrect.", 400);

  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
  if (updateError) {
    return fail("Unable to change password. Check your new password and try again.", 400);
  }

  const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
  if (signOutError) return fail("Password changed. Please log in again.", 200);
  return NextResponse.json({ message: "Password changed. Please log in again." });
}
