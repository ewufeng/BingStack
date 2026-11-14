"use client";

import { SubmitEvent, useState } from "react";
import Link from "next/link";

type AuthFormProps = { mode: "login" | "signup" };

export default function AuthForm({ mode }: AuthFormProps) {
  const isSignup = mode === "signup";
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <main className="flex min-h-screen flex-col overflow-hidden bg-[var(--canvas)] text-[var(--ink)] transition-[background,color] duration-200 px-5 min-[521px]:px-[max(24px,calc((100%_-_1120px)_/_2))]">
      <div className="flex min-h-[62px] items-center justify-between border-b border-[var(--line-soft)] text-[9px] text-[var(--muted)] min-[521px]:min-h-[72px] min-[521px]:text-[11px]"><Link className="hover:text-[var(--ink)]" href="/">← Back to Course Stack</Link></div>
      <section className="m-auto w-full max-w-[410px] py-[34px] pb-[38px]" aria-labelledby="auth-title">
        <div className="mb-[25px] grid size-[42px] place-items-center rounded-[10px] border border-[var(--line)]"><span className="flex h-[22px] w-[22px] scale-[.8] skew-[-18deg] items-end gap-[3px]"><span className="h-[11px] w-[5px] rounded-[2px_2px_1px_1px] bg-[var(--ink)] opacity-[.45]" /><span className="h-[17px] w-[5px] rounded-[2px_2px_1px_1px] bg-[var(--ink)] opacity-[.72]" /><span className="h-[22px] w-[5px] rounded-[2px_2px_1px_1px] bg-[var(--ink)]" /></span></div>
        <div className="mb-3 text-[10px] font-bold tracking-[1.5px] text-[var(--muted)]">{isSignup ? "GET STARTED" : "WELCOME BACK"}</div>
        <h1 className="m-0 text-[31px] leading-[1.12] tracking-[-1.5px] min-[521px]:text-[35px]" id="auth-title">{isSignup ? "Join your course community." : "Good to see you again."}</h1>
        <p className="!mb-[27px] !mt-3 text-[13px] leading-[1.6] text-[var(--muted)]">{isSignup ? "Create an account to share notes, ask questions, and learn together." : "Log in to pick up where your classes left off."}</p>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          {isSignup && <label className="grid gap-[7px] text-[11px] font-semibold">Username<input className="h-11 w-full rounded-md border border-[var(--line)] bg-[var(--canvas)] px-3 !text-xs text-[var(--ink)] outline-none placeholder:text-[var(--muted)] placeholder:opacity-80 focus:border-[var(--muted)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ink)_7%,transparent)]" name="username" type="text" autoComplete="username" placeholder="Your name on Course Stack" required minLength={2} /></label>}
          <label className="grid gap-[7px] text-[11px] font-semibold">Email address<input className="h-11 w-full rounded-md border border-[var(--line)] bg-[var(--canvas)] px-3 !text-xs text-[var(--ink)] outline-none placeholder:text-[var(--muted)] placeholder:opacity-80 focus:border-[var(--muted)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ink)_7%,transparent)]" name="email" type="email" autoComplete="email" placeholder="you@binghamton.edu" required /></label>
          <label className="grid gap-[7px] text-[11px] font-semibold">Password<input className="h-11 w-full rounded-md border border-[var(--line)] bg-[var(--canvas)] px-3 !text-xs text-[var(--ink)] outline-none placeholder:text-[var(--muted)] placeholder:opacity-80 focus:border-[var(--muted)] focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ink)_7%,transparent)]" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "At least 8 characters" : "Your password"} required minLength={isSignup ? 8 : undefined} /></label>
          <button className="mt-[3px] flex min-h-[45px] w-full items-center justify-between gap-6 rounded-[7px] bg-[var(--ink)] px-5 !text-[13px] !font-semibold !text-[var(--canvas)] transition-[transform,background] duration-150 active:translate-y-px hover:opacity-[.84]" type="submit">{isSignup ? "Create account" : "Log in"}<span aria-hidden="true">→</span></button>
          {submitted && <p className="m-0 rounded-md border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-[11px] text-[11px] leading-[1.5] text-[var(--body)]" role="status">Your account form is ready. Authentication will be connected when the auth endpoint is available.</p>}
        </form>

        <p className="!mb-0 !mt-5 text-center text-[11px] text-[var(--muted)]">{isSignup ? "Already have an account?" : "New to Course Stack?"} <Link className="ml-1 font-semibold text-[var(--ink)] underline underline-offset-[3px]" href={isSignup ? "/auth/login" : "/auth/signup"}>{isSignup ? "Log in" : "Create an account"}</Link></p>
      </section>
      <div className="flex min-h-[58px] items-center justify-between border-t border-[var(--line-soft)] text-[9px] text-[var(--muted)] min-[521px]:text-[10px]"><Link className="hover:text-[var(--ink)]" href="/courses">Explore courses</Link><span>Course Stack · Binghamton, NY</span></div>
    </main>
  );
}
