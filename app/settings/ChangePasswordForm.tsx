"use client";

import { useState, type SubmitEvent } from "react";

const unavailableMessage = "Password change is unavailable. Try again in a moment.";

export default function ChangePasswordForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: String(fields.get("currentPassword") ?? ""),
          newPassword: String(fields.get("newPassword") ?? ""),
        }),
      });

      if (!response.ok) {
        if ([400, 401, 413, 415, 429].includes(response.status)) {
          const body = await response.json().catch(() => null);
          if (typeof body?.error === "string") throw new Error(body.error);
        }
        throw new Error(unavailableMessage);
      }

      form.reset();
      setMessage("Your password has been changed.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : unavailableMessage);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit} aria-busy={isSubmitting}>
      <label className="grid gap-1.75 text-detail font-semibold">
        Current password
        <input className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) focus:border-(--color-accent)" name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} />
      </label>
      <label className="grid gap-1.75 text-detail font-semibold">
        New password
        <input className="h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) focus:border-(--color-accent)" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,128}" title="Use 8–128 characters with at least one letter and one number." />
      </label>
      <button className="mt-1 flex min-h-11.25 w-full items-center justify-between gap-6 rounded-course-card bg-(--color-accent) px-5 text-control font-semibold text-(--color-on-accent) transition-auth-submit duration-150 active:translate-y-px hover:bg-(--color-accent-hover) disabled:opacity-60" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Changing password…" : "Change password"}<span aria-hidden="true">→</span>
      </button>
      {message && <p className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)" role="status">{message}</p>}
      {error && <p className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)" role="alert">{error}</p>}
    </form>
  );
}
