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

const colors = ["bg-[#eae5f5] text-[#302b3c]", "bg-[#dfefe4] text-[#345b42]", "bg-[#f6e5d9] text-[#704d3b]", "bg-[#dce9f3] text-[#35536b]", "bg-[#f3dfe2] text-[#71434b]", "bg-[#f5edcf] text-[#665922]"];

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
    <main className="overflow-hidden bg-[var(--canvas)] text-[var(--ink)] transition-[background,color] duration-200">
      <Navbar activePage="courses" />

      <section className="mx-auto min-h-[calc(100vh_-_220px)] w-[calc(100%_-_32px)] max-w-[420px] py-[42px] min-[521px]:min-h-[calc(100vh_-_250px)] min-[521px]:w-[calc(100%_-_40px)] min-[521px]:max-w-[980px] min-[521px]:py-16 min-[521px]:pb-20">
        <div className="mx-auto max-w-[620px] text-center">
          <div className="flex items-center justify-center gap-[9px] text-[10px] font-bold tracking-[1.5px] text-[var(--muted)]"><span className="size-[7px] rounded-full bg-[#36aa7d] shadow-[0_0_0_3px_color-mix(in_srgb,#36aa7d_16%,transparent)]" /> BINGHAMTON UNIVERSITY</div>
          <h1 className="!mb-[10px] !mt-[18px] text-[42px] leading-[1.05] tracking-[-2px] min-[521px]:text-[clamp(40px,6vw,58px)] min-[521px]:tracking-[-2.5px]">Find your course.</h1>
          <p className="!mb-0 text-xs leading-[1.6] text-[var(--muted)] min-[521px]:text-sm">Find your people, share what you know, and get through the semester together.</p>
          <label className="mx-auto mt-7 flex h-[50px] w-full max-w-[610px] items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-3 text-left text-[var(--muted)] shadow-[0_6px_22px_#00000008] focus-within:border-[var(--muted)] focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ink)_7%,transparent)] min-[521px]:h-14 min-[521px]:px-4">
            <SearchIcon /><input className="min-w-0 flex-1 border-0 bg-transparent !text-xs text-[var(--ink)] outline-none placeholder:text-[var(--muted)] min-[521px]:!text-sm" data-course-search autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by course, subject, or code..." aria-label="Search courses" /><kbd className="whitespace-nowrap rounded border border-[var(--line)] px-1.5 py-1 text-[9px] text-[var(--muted)] max-[520px]:hidden">⌘ K</kbd>
          </label>
          <div className="mt-[10px] text-[11px] text-[var(--muted)]">Try <button className="cursor-pointer border-0 bg-transparent px-0.5 !text-[var(--body)] underline" onClick={() => setQuery("CS")}>CS</button>, <button className="cursor-pointer border-0 bg-transparent px-0.5 !text-[var(--body)] underline" onClick={() => setQuery("MATH")}>MATH</button>, or <button className="cursor-pointer border-0 bg-transparent px-0.5 !text-[var(--body)] underline" onClick={() => setQuery("Biology")}>Biology</button></div>
        </div>

        <div className="mt-12 flex items-end justify-between border-b border-[var(--line)] pb-[13px] min-[521px]:mt-16"><div><div className="text-[10px] font-bold tracking-[1.5px] text-[var(--muted)]">COURSE DIRECTORY</div><h2 className="!mb-0 !mt-2 text-[22px] tracking-[-.5px]">{query ? `Results for “${query}”` : "Explore courses"}</h2></div><span className="text-[11px] text-[var(--muted)]">{filteredCourses.length} courses</span></div>
        <div className="mt-[14px] grid grid-cols-1 gap-2 min-[521px]:grid-cols-2 min-[761px]:grid-cols-3">
          {filteredCourses.map(([code, name, department, initials], index) => <a href={`#course-${code.toLowerCase().replaceAll(" ", "-")}`} className="relative flex min-h-[80px] min-w-0 items-center gap-3 rounded-[7px] border border-[var(--line)] bg-[var(--canvas)] py-[13px] pl-[13px] pr-7 text-[var(--ink)] transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[var(--muted)]" key={code}>
            <div className={`grid size-9 shrink-0 place-items-center rounded-[7px] text-xs font-bold ${colors[index % colors.length]}`}>{initials}</div>
            <div className="min-w-0"><div className="text-[8px] font-bold tracking-[.8px] text-[var(--muted)]">{code}</div><h3 className="!my-1 overflow-hidden text-ellipsis whitespace-nowrap text-xs font-semibold">{name}</h3><div className="overflow-hidden text-ellipsis whitespace-nowrap text-[10px] text-[var(--muted)]">{department}</div></div>
            <span className="absolute top-[10px] right-[10px] text-[13px] text-[var(--muted)]">↗</span>
          </a>)}
          {filteredCourses.length === 0 && <div className="col-span-full p-8 text-center text-sm text-[var(--muted)]">No courses found. Check the course code or try a broader search.</div>}
        </div>
      </section>

      <div className="mt-0 min-[651px]:mt-5"><Footer /></div>
    </main>
  );
}

function SearchIcon() { return <svg className="h-[18px] w-[18px] shrink-0 fill-none stroke-current stroke-[1.6]" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg>; }
