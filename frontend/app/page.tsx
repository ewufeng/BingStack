"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

const courses = [
  { code: "CS 350", name: "Operating Systems", department: "Computer Science", posts: 128, color: "bg-[#eae5f5] text-[#302b3c]", initials: "CS" },
  { code: "MATH 314", name: "Linear Algebra", department: "Mathematics", posts: 86, color: "bg-[#dfefe4] text-[#345b42]", initials: "M" },
  { code: "BIOL 113", name: "Intro to Biology", department: "Biological Sciences", posts: 64, color: "bg-[#f6e5d9] text-[#704d3b]", initials: "B" },
  { code: "ECON 160", name: "Microeconomics", department: "Economics", posts: 53, color: "bg-[#dce9f3] text-[#35536b]", initials: "E" },
  { code: "CHEM 105", name: "General Chemistry", department: "Chemistry", posts: 47, color: "bg-[#f3dfe2] text-[#71434b]", initials: "C" },
  { code: "ENG 212", name: "Creative Writing", department: "English", posts: 32, color: "bg-[#f5edcf] text-[#665922]", initials: "W" },
];

export default function Home() {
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
    `${course.code} ${course.name} ${course.department}`.toLowerCase().includes(query.toLowerCase())
  ), [query]);

  return (
    <main className="overflow-hidden bg-[var(--canvas)] text-[var(--ink)] transition-[background,color] duration-200">
      <Navbar />

      <section className="relative mx-auto grid min-h-[656px] max-w-[1280px] grid-cols-2 px-12 pt-24 pb-6 max-[900px]:grid-cols-[.95fr_1.05fr] max-[900px]:px-[27px] max-[650px]:flex max-[650px]:flex-col max-[650px]:px-[22px] max-[650px]:pt-[52px] max-[650px]:pb-[52px]" id="top">
        <div className="relative z-[1] py-[19px] pr-0 pb-[70px] pl-[34px] max-[900px]:pl-2 max-[650px]:px-0 max-[650px]:pt-0 max-[650px]:pb-2">
          <div className="flex items-center gap-[9px] text-[10px] font-bold tracking-[1.5px] text-[var(--ink)]"><span className="size-[7px] rounded-full bg-[#36aa7d] shadow-[0_0_0_3px_color-mix(in_srgb,#36aa7d_16%,transparent)]" /> MADE FOR BINGHAMTON</div>
          <h1 className="!mb-[19px] !mt-[26px] text-[clamp(49px,5.25vw,69px)] leading-[.99] font-semibold tracking-[-3.8px] max-[900px]:text-[55px] max-[650px]:!mt-[22px] max-[650px]:text-[clamp(51px,13vw,68px)] max-[650px]:tracking-[-3px]">Your classes.<br />Your people.<br /><span className="text-[var(--muted)]">All in one place.</span></h1>
          <p className="mb-0 max-w-[385px] text-base leading-[1.65] text-[var(--body)] max-[650px]:max-w-[340px] max-[650px]:text-sm">The campus forum for sharing notes, asking questions, and figuring it out together.</p>
          <div className="mt-[30px] flex items-center gap-[26px] max-[650px]:mt-6 max-[650px]:gap-[18px]">
            <Link href="/courses" className="inline-flex min-h-12 items-center justify-center gap-6 rounded-[7px] bg-[var(--ink)] px-5 text-[13px] font-semibold text-[var(--canvas)] transition-transform duration-150 active:translate-y-px hover:opacity-[.84] max-[650px]:min-h-[45px] max-[650px]:gap-[13px] max-[650px]:px-[14px] max-[650px]:text-[11px]">Find your course <span aria-hidden="true">→</span></Link>
            <a href="#how-it-works" className="text-[13px] font-semibold text-[var(--ink)] hover:text-[var(--muted)] max-[650px]:text-[11px]">See how it works <span className="ml-[7px]" aria-hidden="true">↓</span></a>
          </div>
          <div className="mt-[53px] flex items-center gap-3 text-[11px] text-[var(--muted)] max-[650px]:mt-[29px]">
            <div className="flex pl-0.5 [&>span]:-ml-[3px] [&>span]:grid [&>span]:size-6 [&>span]:place-items-center [&>span]:rounded-full [&>span]:border-2 [&>span]:border-[var(--canvas)] [&>span]:text-[9px] [&>span]:font-bold [&>span:first-child]:bg-[#e8c3a8] [&>span:nth-child(2)]:bg-[#b6d3bf] [&>span:nth-child(3)]:bg-[#d8c5e9] [&>span:nth-child(4)]:bg-[#edce87]"><span className="text-[#252525]">J</span><span className="text-[#252525]">M</span><span className="text-[#252525]">A</span><span className="text-[#252525]">K</span></div>
            <span>Built by students, for students</span>
          </div>
        </div>
        <div className="isolate relative grid min-h-[450px] place-items-center before:absolute before:inset-[22px_20px_20px_5px] before:-z-[2] before:rotate-[-5deg] before:rounded-[48%_52%_50%_50%_/_46%_43%_57%_54%] before:bg-[var(--surface-soft)] before:content-[''] max-[650px]:mt-5 max-[650px]:min-h-[410px] max-[650px]:w-full" aria-label="A preview of a course discussion">
          <div className="absolute -z-[1] size-[420px] rounded-full border border-[var(--line)] max-[650px]:size-[345px]" /><div className="absolute -z-[1] size-[500px] rounded-full border border-[var(--line)] opacity-60 max-[650px]:size-[390px]" />
          <div className="absolute top-[87px] left-[-2px] z-[2] flex -rotate-1 items-center gap-[10px] rounded-[9px] border border-[var(--line)] bg-[var(--canvas)] px-[13px] py-3 shadow-[0_12px_30px_#0000000c] max-[900px]:left-[-10px] max-[650px]:top-[52px] max-[650px]:left-[-3px]"><span className="grid h-[33px] w-7 place-items-center rounded bg-[#fff0ed] text-[7px] font-extrabold text-[#c55a4c]">PDF</span><span><b className="block whitespace-nowrap text-[9px]">Lecture 08 notes</b><small className="mt-1 block whitespace-nowrap text-[8px] text-[var(--muted)]">CS 350 · 2 hours ago</small></span><span className="ml-[5px] text-[15px] text-[var(--muted)]">↓</span></div>
          <div className="absolute right-[-7px] bottom-[94px] z-[2] flex rotate-[3deg] items-center gap-[10px] rounded-[9px] border border-[var(--line)] bg-[var(--canvas)] px-[13px] py-3 shadow-[0_12px_30px_#0000000c] max-[900px]:right-[-4px] max-[650px]:right-[-5px] max-[650px]:bottom-[60px]"><span className="grid size-[27px] place-items-center rounded-full bg-[#d9e8d9] text-xs font-bold text-[#467a57]">m</span><span><b className="block whitespace-nowrap text-[9px]">That finally clicked</b><small className="mt-1 block whitespace-nowrap text-[8px] text-[var(--muted)]">12 replies · MATH 314</small></span></div>
          <div className="w-[340px] min-h-[314px] rotate-[-2.5deg] rounded-[13px] border border-[var(--line)] bg-[var(--canvas)] px-6 pt-[23px] pb-[18px] shadow-[0_24px_55px_#0000000c,0_4px_14px_#00000008] max-[900px]:w-[310px] max-[650px]:w-[min(318px,88vw)]">
            <div className="flex items-center justify-between"><span className="rounded bg-[#edebf6] px-[9px] py-1.5 text-[9px] font-bold tracking-[.7px] text-[#454545]">CS 350</span><span className="text-[21px] tracking-[2px] text-[var(--muted)]">···</span></div>
            <h3 className="!mb-[9px] !mt-[21px] text-[21px] leading-[1.25] tracking-[-.7px]">Can someone explain<br />how deadlocks work?</h3>
            <p className="!mb-4 text-[11px] leading-[1.6] text-[var(--muted)]">I get the four conditions, but I’m still fuzzy on how they all come together in an actual example...</p>
            <div className="h-px bg-[var(--line-soft)]" />
            <div className="flex items-center gap-[9px] py-[14px] pb-[13px]"><div className="grid size-[27px] shrink-0 place-items-center rounded-full bg-[#f1d2c4] text-xs font-bold text-[#6a4235]">r</div><div className="grid gap-[3px]"><b className="text-[10px]">riley chen</b><span className="text-[10px] text-[var(--muted)]">Think of it like a four-way standoff...</span></div><span className="ml-auto text-[11px] text-[var(--muted)]">↳ 8</span></div>
            <div className="flex items-center gap-[17px] text-[9px] text-[var(--muted)]"><span>♡ &nbsp;24</span><span>◷ &nbsp;18 min ago</span><span className="ml-auto text-[9px] font-semibold text-[var(--success)]">● Active</span></div>
          </div>
          <div className="absolute right-2 bottom-3 flex items-center gap-2 text-[8px] font-semibold tracking-[1.2px] text-[var(--muted)] max-[650px]:right-[3px] max-[650px]:bottom-0"><span className="h-px w-[23px] bg-[var(--muted)]" /> REAL STUDENTS. REAL COURSEWORK.</div>
        </div>
        <div className="absolute right-12 bottom-[17px] left-12 flex justify-between text-[8px] font-semibold tracking-[1.25px] text-[var(--muted)] max-[650px]:right-[22px] max-[650px]:bottom-[15px] max-[650px]:left-[22px]"><span>THE CAMPUS STUDY SPOT</span><span>SCROLL TO EXPLORE <span className="ml-2 text-[var(--ink)]">↓</span></span></div>
      </section>

      <section className="bg-[var(--surface-soft)] px-[max(48px,calc((100%_-_1120px)_/_2))] pt-[99px] pb-[105px] max-[900px]:px-[35px] max-[650px]:px-[22px] max-[650px]:py-[73px]" id="courses">
        <div className="flex items-end justify-between max-[650px]:block">
          <div><div className="text-[10px] font-bold tracking-[1.5px] text-[var(--muted)]">A GOOD PLACE TO START</div><h2 className="!mb-0 !mt-[18px] text-[46px] leading-[1.06] font-semibold tracking-[-2.4px] max-[650px]:text-[39px]">Find your corner<br />of campus.</h2></div>
          <p className="mb-1 max-w-[265px] text-[13px] leading-[1.65] text-[var(--muted)] max-[650px]:mt-[17px]">Jump into a course and see what your classmates are talking about.</p>
        </div>
        <div className="mt-[47px] flex items-center justify-between border-b border-[var(--line)] pb-[15px] max-[650px]:mt-[27px] max-[650px]:flex-col-reverse max-[650px]:items-stretch max-[650px]:gap-[13px]">
          <div className="flex gap-[5px] rounded-lg bg-[color-mix(in_srgb,var(--surface)_75%,transparent)] p-1 max-[650px]:w-max max-[650px]:max-w-full"><button className="rounded-[5px] border-0 bg-[var(--canvas)] px-[13px] py-[9px] text-[11px] text-[var(--ink)] shadow-[0_1px_3px_#0000000b] max-[650px]:px-[10px] max-[650px]:text-[10px]">Popular</button><button className="rounded-[5px] border-0 bg-transparent px-[13px] py-[9px] text-[11px] text-[var(--muted)] max-[650px]:px-[10px] max-[650px]:text-[10px]">Recently active</button><button className="rounded-[5px] border-0 bg-transparent px-[13px] py-[9px] text-[11px] text-[var(--muted)] max-[650px]:px-[10px] max-[650px]:text-[10px]">All courses</button></div>
          <label className="flex h-[38px] w-[245px] items-center gap-[9px] rounded-md border border-[var(--line)] bg-[var(--canvas)] px-[10px] text-[var(--muted)] max-[650px]:w-full"><SearchIcon /><input className="min-w-0 w-full border-0 bg-transparent !text-[11px] text-[var(--ink)] outline-none placeholder:text-[var(--muted)]" data-course-search value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courses..." aria-label="Search courses" /><kbd className="whitespace-nowrap rounded-[3px] border border-[var(--line)] px-[5px] py-[3px] text-[8px] text-[var(--muted)]">⌘ K</kbd></label>
        </div>
        <div className="mt-[17px] grid grid-cols-3 gap-3 max-[650px]:grid-cols-1 max-[650px]:gap-[9px]">
          {filteredCourses.map((course) => <a href={`#${course.code.toLowerCase().replaceAll(" ", "-")}`} className="relative flex min-h-[119px] items-center gap-[13px] rounded-[9px] border border-[var(--line-soft)] bg-[var(--canvas)] px-4 py-[19px] transition-[border,transform] duration-150 hover:-translate-y-0.5 hover:border-[var(--muted)] max-[650px]:min-h-[91px] max-[650px]:p-[14px]" key={course.code}>
            <div className={`grid size-[41px] shrink-0 place-items-center rounded-[9px] text-xs font-bold ${course.color}`}>{course.initials}</div>
            <div className="min-w-0"><div className="text-[8px] font-bold tracking-[.8px] text-[var(--muted)]">{course.code}</div><h3 className="!mb-1.5 !mt-[5px] overflow-hidden text-xs font-semibold text-ellipsis whitespace-nowrap">{course.name}</h3><div className="whitespace-nowrap text-[9px] text-[var(--muted)]">{course.department} <span className="px-[3px]">·</span> <b className="font-medium text-[var(--body)]">{course.posts} posts</b></div></div>
            <span className="absolute top-[15px] right-[15px] text-[13px] text-[var(--muted)]">↗</span>
          </a>)}
          {filteredCourses.length === 0 && <div className="col-span-full p-[35px] text-center text-[13px] text-[var(--muted)]">No courses match “{query}”. Try a course code or department.</div>}
        </div>
        <Link href="/courses" className="mx-auto mt-[27px] table text-[11px] font-semibold">Browse all courses <span className="ml-2">→</span></Link>
      </section>

      <section className="mx-auto grid max-w-[1120px] grid-cols-[.85fr_1.15fr] gap-[100px] py-[105px] pb-[112px] max-[900px]:gap-[45px] max-[900px]:px-[35px] max-[900px]:py-[90px] max-[650px]:block max-[650px]:px-[22px] max-[650px]:py-[77px]" id="how-it-works">
        <div><div className="text-[10px] font-bold tracking-[1.5px] text-[var(--muted)]">SIMPLE AS THAT</div><h2 className="!mb-0 !mt-[18px] text-[42px] leading-[1.06] font-semibold tracking-[-2.4px] max-[650px]:text-[39px]">Class is better<br />when we share.</h2><p className="!mb-0 !mt-[18px] max-w-[280px] text-[13px] leading-[1.7] text-[var(--muted)] max-[650px]:mb-[35px]">Everything you need to make the most of every class, together.</p></div>
        <div className="border-t border-[var(--line)]">
          <article className="grid min-h-[109px] grid-cols-[42px_1fr_25px] items-center gap-[14px] border-b border-[var(--line)] max-[650px]:min-h-[104px] max-[650px]:grid-cols-[32px_1fr_20px] max-[650px]:gap-[9px]"><span className="self-start pt-[29px] text-[9px] tracking-[.5px] text-[var(--muted)] max-[650px]:pt-7">01</span><div><h3 className="!mb-[6px] !mt-0 text-sm">Find your course</h3><p className="!mb-0 max-w-[380px] text-[11px] leading-[1.55] text-[var(--muted)] max-[650px]:text-[10px]">Search by course code, name, or department. Your classmates are already there.</p></div><span className="justify-self-end text-[19px] text-[var(--muted)]">⌕</span></article>
          <article className="grid min-h-[109px] grid-cols-[42px_1fr_25px] items-center gap-[14px] border-b border-[var(--line)] max-[650px]:min-h-[104px] max-[650px]:grid-cols-[32px_1fr_20px] max-[650px]:gap-[9px]"><span className="self-start pt-[29px] text-[9px] tracking-[.5px] text-[var(--muted)] max-[650px]:pt-7">02</span><div><h3 className="!mb-[6px] !mt-0 text-sm">Ask, share, discuss</h3><p className="!mb-0 max-w-[380px] text-[11px] leading-[1.55] text-[var(--muted)] max-[650px]:text-[10px]">Post a question, drop in your notes, or share a resource that helped you.</p></div><span className="justify-self-end text-[19px] text-[var(--muted)]">↗</span></article>
          <article className="grid min-h-[109px] grid-cols-[42px_1fr_25px] items-center gap-[14px] border-b border-[var(--line)] max-[650px]:min-h-[104px] max-[650px]:grid-cols-[32px_1fr_20px] max-[650px]:gap-[9px]"><span className="self-start pt-[29px] text-[9px] tracking-[.5px] text-[var(--muted)] max-[650px]:pt-7">03</span><div><h3 className="!mb-[6px] !mt-0 text-sm">Figure it out together</h3><p className="!mb-0 max-w-[380px] text-[11px] leading-[1.55] text-[var(--muted)] max-[650px]:text-[10px]">Get unstuck, trade perspectives, and make the semester a little easier.</p></div><span className="justify-self-end text-[19px] text-[var(--muted)]">✳</span></article>
        </div>
      </section>

      <section className="relative mx-auto mb-[84px] flex min-h-[228px] max-w-[1120px] items-center justify-between overflow-hidden rounded-xl bg-[var(--surface)] px-[54px] py-[46px] max-[900px]:mx-[35px] max-[650px]:mx-4 max-[650px]:mb-[55px] max-[650px]:min-h-[240px] max-[650px]:flex-col max-[650px]:items-start max-[650px]:justify-center max-[650px]:gap-[22px] max-[650px]:px-[25px] max-[650px]:py-[31px]" id="join"><div className="relative z-[1]"><div className="text-[10px] font-bold tracking-[1.5px] text-[var(--muted)]">YOUR CAMPUS, CONNECTED</div><h2 className="!mb-2 !mt-[15px] text-[30px] tracking-[-1.1px] max-[650px]:text-[27px]">Good classes. Better together.</h2><p className="!mb-0 text-xs text-[var(--muted)]">Pull up a chair. Your course community is waiting.</p></div><Link href="/auth/signup" className="relative z-[1] inline-flex min-h-[46px] min-w-[177px] items-center justify-center gap-6 rounded-[7px] bg-[var(--ink)] px-5 text-[13px] font-semibold text-[var(--canvas)] transition-transform duration-150 active:translate-y-px hover:opacity-[.84]">Join Course Stack <span>→</span></Link><div className="absolute right-[245px] bottom-[-84px] text-[250px] leading-none font-bold tracking-[-27px] text-[color-mix(in_srgb,var(--ink)_4%,transparent)] max-[650px]:right-2 max-[650px]:bottom-[-54px] max-[650px]:text-[170px]">cs<span className="text-[var(--accent)]">.</span></div></section>

      <Footer />
    </main>
  );
}

function SearchIcon() { return <svg className="h-[15px] w-[15px] shrink-0 fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg>; }
