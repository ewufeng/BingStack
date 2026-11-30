"use client";

import { type SubmitEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authEndpoint, submitAuth, type AuthMode } from "./api";

type AuthFormProps = { mode: AuthMode };

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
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

    setError("");
    setIsSubmitting(true);
    try {
      if (isSignup) {
        await submitAuth({ mode, credentials: { ...credentials, username: String(fields.get("username") ?? "") } });
        form.reset();
        setAccountCreated(true);
      } else {
        await submitAuth({ mode, credentials });
        form.reset();
        router.replace("/courses");
        return;
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Authentication failed.");
    }
    setIsSubmitting(false);
  }

  return (
    <main className="flex min-h-screen flex-col overflow-hidden bg-(--color-canvas) px-5 text-(--color-ink) transition-page-theme duration-200 course-sm:px-6">
      <div className="mx-auto flex min-h-15.5 w-full max-w-280 items-center justify-between border-b border-(--color-line-soft) text-caption text-(--color-muted) course-sm:min-h-18 course-sm:text-detail"><Link className="hover:text-(--color-ink)" href="/">← Back to Course Stack</Link></div>
      <section className="m-auto w-full max-w-102.5 py-8.5 pb-9.5" aria-labelledby="auth-title">
        <div className="mb-6.25 grid size-10.5 place-items-center rounded-auth-mark border border-(--color-line)"><span className="flex size-5.5 scale-80 -skew-18 items-end gap-0.75"><span className="h-2.75 w-1.25 rounded-stack-bar bg-(--color-ink) opacity-45" /><span className="h-4.25 w-1.25 rounded-stack-bar bg-(--color-ink) opacity-72" /><span className="h-5.5 w-1.25 rounded-stack-bar bg-(--color-ink)" /></span></div>
        <div className="mb-3 text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">{isSignup ? "GET STARTED" : "WELCOME BACK"}</div>
        <h1 className="m-0 text-auth-title leading-auth-title tracking-auth-title course-sm:text-auth-title-wide" id="auth-title">{isSignup ? "Join your course community." : "Good to see you again."}</h1>
        <p className="mb-6.75 mt-3 text-control leading-copy text-(--color-muted)">{isSignup ? "Create an account to share notes, ask questions, and learn together." : "Log in to pick up where your classes left off."}</p>

        {accountCreated ? (
          <p className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)" role="status">Account created. <Link className="font-semibold underline underline-offset-3" href="/auth/login">Log in to continue.</Link></p>
        ) : (
          <form className="grid gap-4" method="post" action={authEndpoint(mode)} onSubmit={handleSubmit} aria-busy={isSubmitting}>
            {isSignup && <label className="grid gap-1.75 text-detail font-semibold">Username<input className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) placeholder:text-(--color-muted) focus:border-(--color-accent)" name="username" type="text" autoComplete="username" placeholder="Your name on Course Stack" required minLength={2} /></label>}
            <label className="grid gap-1.75 text-detail font-semibold">Email address<input className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) placeholder:text-(--color-muted) focus:border-(--color-accent)" name="email" type="email" autoComplete="email" placeholder="you@binghamton.edu" required /></label>
            <label className="grid gap-1.75 text-detail font-semibold">Password<input className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) placeholder:text-(--color-muted) focus:border-(--color-accent)" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "At least 8 characters" : "Your password"} required minLength={isSignup ? 8 : undefined} /></label>
            <button className="mt-0.75 flex min-h-11.25 w-full items-center justify-between gap-6 rounded-course-card bg-(--color-accent) px-5 text-control font-semibold text-(--color-on-accent) transition-auth-submit duration-150 active:translate-y-px hover:bg-(--color-accent-hover) disabled:opacity-60" type="submit" disabled={isSubmitting}>
              {isSubmitting ? submittingLabel : submitLabel}
              <span aria-hidden="true">→</span>
            </button>
            {error && <p className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)" role="alert">{error}</p>}
          </form>
        )}

        {!accountCreated && <p className="mb-0 mt-5 text-center text-detail text-(--color-muted)">{isSignup ? "Already have an account?" : "New to Course Stack?"} <Link className="ml-1 font-semibold text-(--color-ink) underline underline-offset-3" href={isSignup ? "/auth/login" : "/auth/signup"}>{isSignup ? "Log in" : "Create an account"}</Link></p>}
      </section>
      <div className="mx-auto flex min-h-14.5 w-full max-w-280 items-center justify-between border-t border-(--color-line-soft) text-caption text-(--color-muted) course-sm:text-eyebrow"><Link className="hover:text-(--color-ink)" href="/courses">Explore courses</Link><span>Course Stack · Binghamton, NY</span></div>
    </main>
  );
}
