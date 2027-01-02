import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createClient } from "../../../../lib/supabase/server";
import { createAdminClient } from "../../../../lib/supabase/admin";

const WINDOW_SECONDS = 15 * 60;
const IP_LIMIT = 10;
const USER_LIMIT = 5;

function fail(error: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error }, {
    status,
    headers: { "Cache-Control": "no-store", ...Object.fromEntries(new Headers(headers)) },
  });
}

async function consume(bucket: string, limit: number) {
  const { data, error } = await createAdminClient().rpc("consume_auth_rate_limit", {
    p_key: createHash("sha256").update(bucket).digest("hex"),
    p_limit: limit,
    p_window_seconds: WINDOW_SECONDS,
  });
  if (error) throw new Error(`Rate limit RPC failed: ${error.message}`);
  return data === true;
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return fail("Invalid request origin.", 403);
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return fail("Unsupported content type.", 415);
  }
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader && Number(contentLengthHeader) > 4096) return fail("Request is too large.", 413);

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user?.email) return fail("Sign in to change your password.", 401);

  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim() || "unknown";
    if (!(await consume(`password:ip:${ip}`, IP_LIMIT)) || !(await consume(`password:user:${user.id}`, USER_LIMIT))) {
      return fail("Too many attempts. Try again in 15 minutes.", 429, { "Retry-After": String(WINDOW_SECONDS) });
    }
  } catch (error) {
    console.error("Password change rate limit failed:", error);
    return fail("Password change is temporarily unavailable.", 503);
  }

  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).byteLength > 4096) return fail("Request is too large.", 413);
  let body: Record<string, unknown> | null;
  try {
    body = JSON.parse(rawBody || "null") as Record<string, unknown> | null;
  } catch {
    return fail("Invalid request body.", 400);
  }
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (!currentPassword || currentPassword.length > 128) return fail("Enter your current password.", 400);
  if (newPassword.length < 8 || newPassword.length > 128 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return fail("New password must be 8–128 characters and include a letter and a number.", 400);
  }
  if (currentPassword === newPassword) return fail("Choose a password different from your current password.", 400);

  const { error: verifyError } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (verifyError) {
    if (verifyError.status === 429) return fail("Too many attempts. Try again later.", 429);
    return fail("Current password is incorrect.", 401);
  }

  const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
  if (updateError) {
    console.error("Supabase password update failed:", { code: updateError.code, status: updateError.status });
    if (updateError.status === 429) return fail("Too many attempts. Try again later.", 429);
    return fail("Unable to change password. Check the new password and try again.", 400);
  }

  return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
}
