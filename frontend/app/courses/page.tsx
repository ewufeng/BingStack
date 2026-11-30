"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const courses = [
  ["CS 101", "Intro to Computer Science", "Computer Science", "CS"],
  ["CS 120", "Intro to Programming", "Computer Science", "CS"],
  ["CS 220", "Data Structures", "Computer Science", "CS"],
  ["CS 240", "Computer Organization", "Computer Science", "CS"],
  ["CS 301", "Ethics in Computer Science", "Computer Science", "CS"],
  ["CS 350", "Operating Systems", "Computer Science", "CS"],
  ["CS 373", "Automata Theory", "Computer Science", "CS"],
  ["CS 432", "Introduction to Machine Learning", "Computer Science", "CS"],
  ["MATH 147", "Calculus I", "Mathematics", "M"],
  ["MATH 148", "Calculus II", "Mathematics", "M"],
  ["MATH 223", "Calculus III", "Mathematics", "M"],
  ["MATH 314", "Linear Algebra", "Mathematics", "M"],
  ["BIOL 113", "Introductory Biology", "Biological Sciences", "B"],
  ["BIOL 311", "Cell Biology", "Biological Sciences", "B"],
  ["CHEM 104", "General Chemistry I", "Chemistry", "C"],
  ["CHEM 105", "General Chemistry II", "Chemistry", "C"],
  ["PHYS 121", "General Physics I", "Physics", "P"],
  ["PHYS 122", "General Physics II", "Physics", "P"],
  ["ECON 160", "Microeconomics", "Economics", "E"],
  ["ECON 162", "Macroeconomics", "Economics", "E"],
  ["PSYC 111", "General Psychology", "Psychology", "P"],
  ["SOC 100", "Intro to Sociology", "Sociology", "S"],
  ["HIST 105", "Global History", "History", "H"],
  ["ENG 212", "Creative Writing", "English", "W"],
  ["WRIT 111", "College Writing", "Writing", "W"],
  ["PPL 215", "Public Speaking", "Philosophy, Politics & Law", "P"],
  ["ANTH 111", "Cultural Anthropology", "Anthropology", "A"],
  ["ART 110", "Art History", "Art History", "A"],
  ["POLI 101", "American Government", "Political Science", "P"],
  ["LING 114", "Language and Society", "Linguistics", "L"],
];

const colors = ["bg-(--color-directory-lavender) text-(--color-directory-on-lavender)", "bg-(--color-accent-soft) text-(--color-accent)", "bg-(--color-directory-peach) text-(--color-directory-on-peach)", "bg-(--color-directory-blue) text-(--color-directory-on-blue)", "bg-(--color-directory-rose) text-(--color-directory-on-rose)", "bg-(--color-directory-yellow) text-(--color-directory-on-yellow)"];

export default function CoursesPage() {
  const [query, setQuery] = useState("");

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

  const filteredCourses = useMemo(() => courses.filter((course) =>
    course.join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ), [query]);

  return (
    <main className="flex min-h-screen flex-col overflow-hidden bg-(--color-canvas) text-(--color-ink) transition-page-theme duration-200">
      <Navbar activePage="courses" />

      <section className="mx-auto w-full max-w-113 flex-1 px-4 py-10.5 course-sm:max-w-255 course-sm:px-5 course-sm:pt-16 course-sm:pb-20">
        <div className="mx-auto max-w-155 text-center">
          <div className="flex items-center justify-center gap-2.25 text-eyebrow font-bold tracking-eyebrow text-(--color-muted)"><span className="size-1.75 rounded-full bg-(--color-accent) shadow-course-accent" /> BINGHAMTON UNIVERSITY</div>
          <h1 className="mb-2.5 mt-4.5 text-directory-title leading-directory-title tracking-directory-title course-sm:text-directory-title-wide course-sm:tracking-directory-title-wide">Find your course.</h1>
          <p className="mb-0 text-xs leading-copy text-(--color-muted) course-sm:text-sm">Find your people, share what you know, and get through the semester together.</p>
          <label className="mx-auto mt-7 flex h-12.5 w-full max-w-152.5 items-center gap-3 rounded-lg border border-(--color-control-line) bg-(--color-surface) px-3 text-left text-(--color-muted) shadow-course-search focus-within:border-(--color-accent) focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--color-accent) course-sm:h-14 course-sm:px-4">
            <SearchIcon /><input className="min-w-0 flex-1 border-0 bg-transparent text-xs text-(--color-ink) outline-none placeholder:text-(--color-muted) course-sm:text-sm" data-course-search autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by course, subject, or code..." aria-label="Search courses" /><kbd className="whitespace-nowrap rounded border border-(--color-line) px-1.5 py-1 text-caption text-(--color-muted) max-course-sm:hidden">⌘ K</kbd>
          </label>
          <div className="mt-2.5 text-detail text-(--color-muted)">Try <button className="cursor-pointer border-0 bg-transparent px-0.5 text-(--color-body) underline" onClick={() => setQuery("CS")}>CS</button>, <button className="cursor-pointer border-0 bg-transparent px-0.5 text-(--color-body) underline" onClick={() => setQuery("MATH")}>MATH</button>, or <button className="cursor-pointer border-0 bg-transparent px-0.5 text-(--color-body) underline" onClick={() => setQuery("Biology")}>Biology</button></div>
        </div>

        <div className="mt-12 flex items-end justify-between border-b border-(--color-line) pb-3.25 course-sm:mt-16"><div><div className="text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">COURSE DIRECTORY</div><h2 className="mb-0 mt-2 text-directory-heading tracking-directory-heading">{query ? `Results for “${query}”` : "Explore courses"}</h2></div><span className="text-detail text-(--color-muted)">{filteredCourses.length} courses</span></div>
        <div className="mt-3.5 grid grid-cols-1 gap-2 course-sm:grid-cols-2 directory-wide:grid-cols-3">
          {filteredCourses.map(([code, name, department, initials], index) => <a href={`#course-${code.toLowerCase().replaceAll(" ", "-")}`} className="relative flex min-h-20 min-w-0 items-center gap-3 rounded-course-card border border-(--color-line) bg-(--color-canvas) py-3.25 pl-3.25 pr-7 text-(--color-ink) transition-course-card duration-150 hover:-translate-y-0.5 hover:border-(--color-muted)" key={code}>
            <div className={`grid size-9 shrink-0 place-items-center rounded-course-card text-xs font-bold ${colors[index % colors.length]}`}>{initials}</div>
            <div className="min-w-0"><div className="text-course-code font-bold tracking-course-code text-(--color-muted)">{code}</div><h3 className="my-1 overflow-hidden text-ellipsis whitespace-nowrap text-xs font-semibold">{name}</h3><div className="overflow-hidden text-ellipsis whitespace-nowrap text-eyebrow text-(--color-muted)">{department}</div></div>
            <span className="absolute top-2.5 right-2.5 text-control text-(--color-muted)">↗</span>
          </a>)}
          {filteredCourses.length === 0 && <div className="col-span-full p-8 text-center text-sm text-(--color-muted)">No courses found. Check the course code or try a broader search.</div>}
        </div>
      </section>

      <div className="mt-0 directory-footer:mt-5"><Footer /></div>
    </main>
  );
}

function SearchIcon() { return <svg className="size-4.5 shrink-0 fill-none stroke-current" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg>; }
