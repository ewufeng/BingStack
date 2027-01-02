import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import type { AccountMenuProps } from "../../lib/types";

export default function AccountMenu({ username, onSignedOut }: AccountMenuProps) {
  const menuId = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [open]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (open && event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    setError("");
    try {
      const response = await fetch("/api/auth/session", {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (response.status !== 204) throw new Error("Unable to sign out.");
    } catch {
      setError("Couldn’t sign out. Try again.");
      setSigningOut(false);
      return;
    }

    onSignedOut();
  }

  return (
    <div
      className="relative"
      ref={container}
      onKeyDown={handleKeyDown}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-1 text-detail font-semibold text-(--color-body) hover:text-(--color-accent)"
        title={username}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(value => !value)}
      >
        <span className="max-w-20 truncate course-sm:max-w-44">{username}</span>
        <svg className="size-3 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute end-0 top-full z-30 mt-2 w-40 rounded-md border border-(--color-line) bg-(--color-surface) p-1 text-detail shadow-lg"
      >
        <Link href="/settings" className="block w-full rounded px-3 py-2 text-start font-semibold text-(--color-ink) hover:bg-(--color-surface-soft)" onClick={() => setOpen(false)}>
          Settings
        </Link>
        <button
          type="button"
          className="block w-full cursor-pointer rounded px-3 py-2 text-start font-semibold text-(--color-ink) hover:bg-(--color-surface-soft) disabled:opacity-60"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
        {error && <p role="alert" className="px-3 py-2 text-(--color-body)">{error}</p>}
      </div>
    </div>
  );
}
