"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AccountMenu from "./AccountMenu";

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function getTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerTheme() {
  return "light";
}

export default function Navbar() {
  const pathname = usePathname();
  const isCoursesPage = pathname.startsWith("/courses");
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, getServerTheme);
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/auth/session", {
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) return null;
      const { user } = await response.json();
      return user;
    }).then(user => {
      if (!controller.signal.aborted) setUsername(user?.username ?? null);
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  function toggleTheme() {
    const nextTheme = getTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("bingstack-theme", nextTheme);
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="brand" href="/" aria-label="BingStack home">
          <span className="brand__mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand__word">BingStack</span>
        </Link>
        <nav className="site-header__nav" aria-label="Main navigation">
          <Link href="/courses" aria-current={isCoursesPage ? "page" : undefined}>Explore courses</Link>
          <Link href="/#how-it-works">How it works</Link>
        </nav>
        <div className="site-header__actions">
          <button className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
          {username ? (
            <AccountMenu username={username} onSignedOut={() => setUsername(null)} />
          ) : (
            <>
              <Link className="site-header__login" href="/auth/login">Log in</Link>
              <Link className="mobile-join" href="/auth/signup">Join</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function MoonIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" /></svg>; }
function SunIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>; }
