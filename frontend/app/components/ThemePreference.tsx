"use client";

import { useEffect } from "react";

export default function ThemePreference() {
  useEffect(() => {
    const saved = localStorage.getItem("course-stack-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = saved === "dark" || saved === "light" ? saved : preferred;
  }, []);

  return null;
}
