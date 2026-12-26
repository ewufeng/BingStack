"use client";

import { useEffect, useMemo, useState } from "react";
import { courseInitials, courseStatusMessage, courseTitle, filterCourses, useCourseCatalog } from "./catalog";

const colors = ["bg-(--color-directory-lavender) text-(--color-directory-on-lavender)", "bg-(--color-accent-soft) text-(--color-accent)", "bg-(--color-directory-peach) text-(--color-directory-on-peach)", "bg-(--color-directory-blue) text-(--color-directory-on-blue)", "bg-(--color-directory-rose) text-(--color-directory-on-rose)", "bg-(--color-directory-yellow) text-(--color-directory-on-yellow)"];
const COURSES_PER_PAGE = 15;

export default function CourseDirectory() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const catalog = useCourseCatalog();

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

  const filteredCourses = useMemo(() => filterCourses(catalog, query), [catalog, query]);
  const pageCount = Math.ceil(filteredCourses.length / COURSES_PER_PAGE);
  const pageStart = (page - 1) * COURSES_PER_PAGE;
  const visibleCourses = filteredCourses.slice(pageStart, pageStart + COURSES_PER_PAGE);

  function updateQuery(nextQuery: string) {
    setQuery(nextQuery);
    setPage(1);
    setPageInput("1");
  }

  function goToPage(nextPage: number) {
    const targetPage = Math.max(1, Math.min(pageCount, nextPage));
    setPage(targetPage);
    setPageInput(String(targetPage));
  }

  function commitPageInput() {
    const requestedPage = Number(pageInput);
    if (!Number.isInteger(requestedPage)) {
      setPageInput(String(page));
      return;
    }

    goToPage(requestedPage);
  }

  return (
    <main className="flex flex-1 flex-col overflow-hidden bg-(--color-canvas) text-(--color-ink) transition-page-theme duration-200">
      <section className="mx-auto w-full max-w-113 flex-1 px-4 py-10.5 course-sm:max-w-255 course-sm:px-5 course-sm:pt-16 course-sm:pb-20">
        <div className="mx-auto max-w-155 text-center">
          <div className="flex items-center justify-center gap-2.25 text-eyebrow font-bold tracking-eyebrow text-(--color-muted)"><span className="size-1.75 rounded-full bg-(--color-accent) shadow-course-accent" /> BINGHAMTON UNIVERSITY</div>
          <h1 className="mb-2.5 mt-4.5 text-directory-title leading-directory-title tracking-directory-title course-sm:text-directory-title-wide course-sm:tracking-directory-title-wide">Find your course.</h1>
          <p className="mb-0 text-xs leading-copy text-(--color-muted) course-sm:text-sm">Find your people, share what you know, and get through the semester together.</p>
          <label className="mx-auto mt-7 flex h-12.5 w-full max-w-152.5 items-center gap-3 rounded-lg border border-(--color-control-line) bg-(--color-surface) px-3 text-left text-(--color-muted) shadow-course-search focus-within:border-(--color-accent) focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--color-accent) course-sm:h-14 course-sm:px-4">
            <SearchIcon /><input className="min-w-0 flex-1 border-0 bg-transparent text-xs text-(--color-ink) outline-none placeholder:text-(--color-muted) course-sm:text-sm" data-course-search autoFocus value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Search by course name or subject code…" aria-label="Search courses" /><kbd className="whitespace-nowrap rounded border border-(--color-line) px-1.5 py-1 text-caption text-(--color-muted) max-course-sm:hidden">⌘ K</kbd>
          </label>
          <div className="mt-2.5 text-detail text-(--color-muted)">Try <button className="cursor-pointer border-0 bg-transparent px-0.5 text-(--color-body) underline" onClick={() => updateQuery("CS")}>CS</button>, <button className="cursor-pointer border-0 bg-transparent px-0.5 text-(--color-body) underline" onClick={() => updateQuery("MATH")}>MATH</button>, or <button className="cursor-pointer border-0 bg-transparent px-0.5 text-(--color-body) underline" onClick={() => updateQuery("BIOL")}>BIOL</button></div>
        </div>

        <div className="mt-12 flex items-end justify-between border-b border-(--color-line) pb-3.25 course-sm:mt-16"><div><div className="text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">COURSE DIRECTORY</div><h2 className="mb-0 mt-2 text-directory-heading tracking-directory-heading">{query ? `Results for “${query}”` : "Explore courses"}</h2></div>{catalog.status === "ready" && <span className="text-detail text-(--color-muted)">{filteredCourses.length} {filteredCourses.length === 1 ? "course" : "courses"}</span>}</div>
        <div className="mt-3.5 grid grid-cols-1 gap-2 course-sm:grid-cols-2 directory-wide:grid-cols-3">
          {visibleCourses.map((course, index) => <article className="flex min-h-20 min-w-0 items-center gap-3 rounded-course-card border border-(--color-line) bg-(--color-canvas) py-3.25 pl-3.25 pr-3.25 text-(--color-ink)" key={course.id}>
            <div className={`grid size-9 shrink-0 place-items-center rounded-course-card text-xs font-bold ${colors[index % colors.length]}`}>{courseInitials(course)}</div>
            <div className="min-w-0">{course.code && <div className="text-course-code font-bold tracking-course-code text-(--color-muted)">{course.code}</div>}<h3 className="my-1 overflow-hidden text-ellipsis whitespace-nowrap text-xs font-semibold">{courseTitle(course)}</h3></div>
          </article>)}
          {filteredCourses.length === 0 && <div className="col-span-full p-8 text-center text-sm text-(--color-muted)" role="status">{courseStatusMessage(catalog)}</div>}
        </div>
        {pageCount > 1 && <nav className="mt-5 flex items-center justify-between gap-4" aria-label="Course pages">
          <p className="m-0 text-detail text-(--color-muted)" aria-live="polite">Showing {pageStart + 1}–{Math.min(pageStart + COURSES_PER_PAGE, filteredCourses.length)} of {filteredCourses.length}</p>
          <div className="flex items-center gap-2">
            <button className="grid size-8 cursor-pointer place-items-center rounded-md border border-(--color-line) text-(--color-ink) disabled:cursor-not-allowed disabled:opacity-50" type="button" onClick={() => goToPage(page - 1)} disabled={page === 1} aria-label="Previous page">←</button>
            <label className="flex items-center gap-1.5 text-detail text-(--color-muted)">
              <span className="sr-only">Go to page</span>
              <input className="h-8 w-10 rounded-md border border-(--color-line) bg-(--color-canvas) text-center text-(--color-ink)" type="number" inputMode="numeric" min={1} max={pageCount} value={pageInput} onChange={(event) => setPageInput(event.target.value)} onBlur={commitPageInput} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} aria-label="Page number" />
              <span>of {pageCount}</span>
            </label>
            <button className="grid size-8 cursor-pointer place-items-center rounded-md border border-(--color-line) text-(--color-ink) disabled:cursor-not-allowed disabled:opacity-50" type="button" onClick={() => goToPage(page + 1)} disabled={page === pageCount} aria-label="Next page">→</button>
          </div>
        </nav>}
      </section>
    </main>
  );
}

function SearchIcon() { return <svg className="size-4.5 shrink-0 fill-none stroke-current" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg>; }
