"use client";

import { type SubmitEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AuthMode } from "../../lib/types";

const unavailableMessage = "Authentication is unavailable. Try again in a moment.";

type AuthFormProps = { mode: AuthMode };

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const [verificationEmailSent, setVerificationEmailSent] = useState(false);
  const [error, setError] = useState("");
  const submitLabel = isSignup ? "Create account" : "Log in";
  const submittingLabel = isSignup ? "Creating account…" : "Logging in…";

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const credentials = {
      email: String(fields.get("email") ?? ""),
      password: String(fields.get("password") ?? ""),
    };
    const requestCredentials = isSignup
      ? { ...credentials, username: String(fields.get("username") ?? "") }
      : credentials;

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestCredentials),
      }).catch(() => {
        throw new Error(unavailableMessage);
      });
      const expectedStatus = isSignup ? 201 : 200;

      if (response.status !== expectedStatus) {
        if ([400, 401, 409, 413, 415, 429].includes(response.status)) {
          const body = await response.json().catch(() => null);
          if (typeof body?.error === "string") throw new Error(body.error);
        }
        throw new Error(unavailableMessage);
      }

      const result = await response.json() as { emailVerificationRequired?: boolean };
      if (isSignup) {
        setVerificationEmailSent(result.emailVerificationRequired === true);
        form.reset();
        setAccountCreated(true);
      } else {
        form.reset();
        router.replace("/courses");
        return;
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Authentication failed.",
      );
    }

    setIsSubmitting(false);
  }

  return (
    <main className="flex min-h-screen flex-col overflow-hidden bg-(--color-canvas) px-5 text-(--color-ink) transition-page-theme duration-200 course-sm:px-6">
      <div className="mx-auto flex min-h-15.5 w-full max-w-280 items-center justify-between border-b border-(--color-line-soft) text-caption text-(--color-muted) course-sm:min-h-18 course-sm:text-detail">
        <Link className="hover:text-(--color-ink)" href="/">
          ← Back to BingStack
        </Link>
      </div>

      <section
        className="m-auto w-full max-w-102.5 py-8.5 pb-9.5"
        aria-labelledby="auth-title"
      >
        <div className="mb-6.25 grid size-10.5 place-items-center rounded-auth-mark border border-(--color-line)">
          <span className="flex size-5.5 scale-80 -skew-18 items-end gap-0.75">
            <span className="h-2.75 w-1.25 rounded-stack-bar bg-(--color-ink) opacity-45" />
            <span className="h-4.25 w-1.25 rounded-stack-bar bg-(--color-ink) opacity-72" />
            <span className="h-5.5 w-1.25 rounded-stack-bar bg-(--color-ink)" />
          </span>
        </div>

        <div className="mb-3 text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">
          {isSignup ? "GET STARTED" : "WELCOME BACK"}
        </div>
        <h1
          className="m-0 text-auth-title leading-auth-title tracking-auth-title course-sm:text-auth-title-wide"
          id="auth-title"
        >
          {isSignup
            ? "Join your course community."
            : "Good to see you again."}
        </h1>
        <p className="mb-6.75 mt-3 text-control leading-copy text-(--color-muted)">
          {isSignup
            ? "Create an account to share notes, ask questions, and learn together."
            : "Log in to pick up where your classes left off."}
        </p>

        {accountCreated ? (
          <p
            className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)"
            role="status"
          >
            {verificationEmailSent
              ? "Account created. Check your inbox for an email to verify your address. "
              : "Account created. "}
            <Link
              className="font-semibold underline underline-offset-3"
              href="/auth/login"
            >
              Log in to continue.
            </Link>
          </p>
        ) : (
          <form
            className="grid gap-4"
            method="post"
            action={`/api/auth/${mode}`}
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
          >
            {isSignup && (
              <label className="grid gap-1.75 text-detail font-semibold">
                Username
                <input
                  className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) placeholder:text-(--color-muted) focus:border-(--color-accent)"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Your name on BingStack"
                  required
                  minLength={2}
                  maxLength={24}
                  pattern="[A-Za-z0-9_]{2,24}"
                  title="Use 2–24 letters, numbers, or underscores."
                />
              </label>
            )}

            <label className="grid gap-1.75 text-detail font-semibold">
              Email address
              <input
                className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) placeholder:text-(--color-muted) focus:border-(--color-accent)"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@binghamton.edu"
                required
                maxLength={254}
                pattern=".+@binghamton.edu"
                title="Use your @binghamton.edu email address."
              />
            </label>

            <label className="grid gap-1.75 text-detail font-semibold">
              Password
              <input
                className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) placeholder:text-(--color-muted) focus:border-(--color-accent)"
                name="password"
                type="password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder={
                  isSignup
                    ? "At least 8 characters, with a letter and number"
                    : "Your password"
                }
                required
                minLength={isSignup ? 8 : undefined}
                maxLength={128}
                pattern={
                  isSignup ? "(?=.*[A-Za-z])(?=.*[0-9]).{8,128}" : undefined
                }
                title={
                  isSignup
                    ? "Use 8–128 characters with at least one letter and one number."
                    : undefined
                }
              />
            </label>

            <button
              className="mt-0.75 flex min-h-11.25 w-full items-center justify-between gap-6 rounded-course-card bg-(--color-accent) px-5 text-control font-semibold text-(--color-on-accent) transition-auth-submit duration-150 active:translate-y-px hover:bg-(--color-accent-hover) disabled:opacity-60"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? submittingLabel : submitLabel}
              <span aria-hidden="true">→</span>
            </button>

            {error && (
              <p
                className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)"
                role="alert"
              >
                {error}
              </p>
            )}
          </form>
        )}

        {!accountCreated && (
          <p className="mb-0 mt-5 text-center text-detail text-(--color-muted)">
            {isSignup ? "Already have an account?" : "New to BingStack?"}{" "}
            <Link
              className="ml-1 font-semibold text-(--color-ink) underline underline-offset-3"
              href={isSignup ? "/auth/login" : "/auth/signup"}
            >
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        )}
      </section>

      <div className="mx-auto flex min-h-14.5 w-full max-w-280 items-center justify-between border-t border-(--color-line-soft) text-caption text-(--color-muted) course-sm:text-eyebrow">
        <Link className="hover:text-(--color-ink)" href="/courses">
          Explore courses
        </Link>
        <span>BingStack · Binghamton, NY</span>
      </div>
    </main>
  );
}
