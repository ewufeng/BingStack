"use client";

import { useState, type SubmitEvent } from "react";

const inputClassName = "h-11 w-full rounded-md border border-(--color-control-line) bg-(--color-surface) px-3 text-xs text-(--color-ink) placeholder:text-(--color-muted) focus:border-(--color-accent)";

export default function ChangePasswordForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: String(values.get("currentPassword") ?? ""),
          newPassword: String(values.get("newPassword") ?? ""),
          confirmPassword: String(values.get("confirmPassword") ?? ""),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.error === "string" ? result.error : "Unable to change password. Try again.");
      form.reset();
      setSuccess(typeof result?.message === "string" ? result.message : "Password changed successfully.");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to change password. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit} aria-busy={isSubmitting}>
      <label className="grid gap-1.75 text-detail font-semibold">
        Current password
        <input className={inputClassName} name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} />
      </label>

      <label className="grid gap-1.75 text-detail font-semibold">
        New password
        <input className={inputClassName} name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,128}" title="Use 8–128 characters with at least one letter and one number." />
      </label>

      <label className="grid gap-1.75 text-detail font-semibold">
        Confirm new password
        <input className={inputClassName} name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} />
      </label>

      <button className="mt-0.75 flex min-h-11.25 w-full items-center justify-between gap-6 rounded-course-card bg-(--color-accent) px-5 text-control font-semibold text-(--color-on-accent) transition-auth-submit duration-150 active:translate-y-px hover:bg-(--color-accent-hover) disabled:opacity-60" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Changing password…" : "Change password"}
        <span aria-hidden="true">→</span>
      </button>

      {error && <p className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)" role="alert">{error}</p>}
      {success && <p className="m-0 rounded-md border border-(--color-line) bg-(--color-surface-soft) px-3 py-2.75 text-detail leading-normal text-(--color-body)" role="status">{success}</p>}
    </form>
  );
}
