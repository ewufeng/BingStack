"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type NavbarProps = { activePage?: "home" | "courses" };

export default function Navbar({ activePage = "home" }: NavbarProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = localStorage.getItem("course-stack-theme");
      const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      const activeTheme = saved === "dark" || saved === "light" ? saved : preferred;
      setTheme(activeTheme);
      document.documentElement.dataset.theme = activeTheme;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("course-stack-theme", nextTheme);
  }

  return (
    <header className="mx-auto flex h-[76px] max-w-[1280px] items-center justify-between border-b border-[var(--line-soft)] px-12 max-[900px]:px-[27px] max-[650px]:h-[65px] max-[650px]:px-5">
      <Link className="inline-flex items-center gap-[10px] text-lg font-bold tracking-[-1px]" href="/" aria-label="Course Stack home">
        <span className="flex h-[22px] w-[22px] skew-[-18deg] items-end gap-[3px]"><span className="h-[11px] w-[5px] rounded-[2px_2px_1px_1px] bg-[var(--ink)] opacity-[.45]" /><span className="h-[17px] w-[5px] rounded-[2px_2px_1px_1px] bg-[var(--ink)] opacity-[.72]" /><span className="h-[22px] w-[5px] rounded-[2px_2px_1px_1px] bg-[var(--ink)]" /></span>
        <span>course<span className="font-normal text-[var(--muted)]">stack</span></span>
      </Link>
      <nav className="flex items-center gap-8 max-[650px]:hidden" aria-label="Main navigation">
        <Link className="text-[13px] font-medium text-[var(--body)] hover:text-[var(--muted)]" href="/courses">Explore courses</Link>
      </nav>
      <div className="flex items-center gap-[23px] max-[650px]:gap-[11px]">
        <button className="grid size-[38px] cursor-pointer place-items-center rounded-full border border-[var(--line)] bg-transparent max-[650px]:size-9" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
        <Link className="text-[13px] font-medium text-[var(--body)] hover:text-[var(--muted)] max-[650px]:hidden" href="/auth/login">Log in</Link>
      </div>
    </header>
  );
}

function MoonIcon() {
  return <svg className="h-[17px] w-[17px] fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" /></svg>;
}

function SunIcon() {
  return <svg className="h-[17px] w-[17px] fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>;
}
