"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readSession } from "../auth/api";
import AccountMenu from "./AccountMenu";

type NavbarProps = { activePage?: "home" | "courses" };

export default function Navbar({ activePage = "home" }: NavbarProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void readSession(controller.signal).then(
      user => {
        if (!controller.signal.aborted) setUsername(user?.username ?? null);
      },
      () => {},
    );
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("course-stack-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const activeTheme = saved === "dark" || saved === "light" ? saved : preferred;
    setTheme(activeTheme);
    document.documentElement.dataset.theme = activeTheme;
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("course-stack-theme", nextTheme);
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="brand" href="/" aria-label="Course Stack home">
          <span className="brand__mark" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand__word">course<span>stack</span></span>
        </Link>
        <nav className="site-header__nav" aria-label="Main navigation">
          <Link href="/courses" aria-current={activePage === "courses" ? "page" : undefined}>Explore courses</Link>
          <a href="/#how-it-works">How it works</a>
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
