"use client";

import { useEffect, useState } from "react";

type Course = {
  id: number;
  code: string | null;
  name: string | null;
  description: string | null;
};

type Catalog =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; courses: Course[] };

export function useCourseCatalog() {
  const [catalog, setCatalog] = useState<Catalog>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourses() {
      try {
        const response = await fetch("/api/courses", { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load courses.");

        const { courses }: { courses: Course[] } = await response.json();
        if (!Array.isArray(courses)) throw new Error("Invalid course catalog.");
        if (!controller.signal.aborted) setCatalog({ status: "ready", courses });
      } catch {
        if (!controller.signal.aborted) setCatalog({ status: "error" });
      }
    }

    void loadCourses();
    return () => controller.abort();
  }, []);

  return catalog;
}

export function filterCourses(catalog: Catalog, query: string) {
  if (catalog.status !== "ready") return [];

  const search = query.trim().toLowerCase();
  if (!search) return catalog.courses;

  return catalog.courses.filter(({ code, name, description }) =>
    [code, name, description].some((value) => value?.toLowerCase().includes(search))
  );
}

export function courseTitle({ name, code }: Course) {
  return name || code || "Untitled course";
}

export function courseInitials(course: Course) {
  const subject = course.code?.split(/[\s-]+/, 1)[0];
  return subject?.slice(0, 2) || courseTitle(course).slice(0, 2).toUpperCase();
}

export function courseStatusMessage(catalog: Catalog) {
  if (catalog.status === "loading") return "Loading courses…";
  if (catalog.status === "error") return "Courses are temporarily unavailable. Try again in a moment.";
  if (catalog.courses.length === 0) return "No courses are available yet.";
  return "No courses match your search. Try a course code or name.";
}
