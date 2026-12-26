"use client";

import { useEffect, useState } from "react";
import type { Course, CourseCatalog, CourseCatalogResponse } from "../../lib/types";

export function useCourseCatalog() {
  const [catalog, setCatalog] = useState<CourseCatalog>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourses() {
      try {
        const response = await fetch("/api/courses", {
          method: "GET",
          signal: controller.signal,
          credentials: "same-origin",
        });
        if (!response.ok) throw new Error("Unable to load courses.");

        const body = (await response.json()) as CourseCatalogResponse;
        if (!Array.isArray(body.courses)) throw new Error("Invalid course catalog.");
        const courses = body.courses as Course[];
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

export function useCourseSearchShortcut() {
  useEffect(() => {
    function focusCourseSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>("[data-course-search]")?.focus();
      }
    }

    window.addEventListener("keydown", focusCourseSearch);
    return () => window.removeEventListener("keydown", focusCourseSearch);
  }, []);
}

export function filterCourses(catalog: CourseCatalog, query: string) {
  if (catalog.status !== "ready") return [];

  const search = query.trim().toLowerCase();
  if (!search) return catalog.courses;

  return catalog.courses.filter(({ code, name }) =>
    [code, name].some((value) => value?.toLowerCase().includes(search))
  );
}

export function courseTitle({ name, code }: Course) {
  return name || code || "Untitled course";
}

export function courseInitials(course: Course) {
  const subject = course.code?.split(/[\s-]+/, 1)[0];
  return subject?.slice(0, 2) || courseTitle(course).slice(0, 2).toUpperCase();
}

export function courseStatusMessage(catalog: CourseCatalog) {
  if (catalog.status === "loading") return "Loading courses…";
  if (catalog.status === "error") return "Courses are temporarily unavailable. Try again in a moment.";
  if (catalog.courses.length === 0) return "No courses are available yet.";
  return "No courses match your search. Try a course code or name.";
}
