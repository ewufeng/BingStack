"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import Navbar from "./components/Navbar";
import { courseInitials, courseStatusMessage, courseTitle, filterCourses, useCourseCatalog } from "./courses/catalog";

const courseColors = [
  "course-card__icon--lavender",
  "course-card__icon--mint",
  "course-card__icon--peach",
  "course-card__icon--blue",
  "course-card__icon--rose",
  "course-card__icon--yellow",
];

export default function HomeContent({ footer }: { footer: ReactNode }) {
  const [query, setQuery] = useState("");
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

  const previewCourses = useMemo(() => filterCourses(catalog, query).slice(0, courseColors.length), [catalog, query]);

  return (
    <main className="site-shell">
      <Navbar />

      <section className="hero page-width" id="top">
        <div className="hero__copy">
          <div className="eyebrow"><span className="eyebrow__dot" /> BINGHAMTON UNIVERSITY</div>
          <h1>Campus life,<br /><span>in the same place.</span></h1>
          <p className="hero__intro">A space for your classes to come together. Share notes, ask questions, and learn from the people right there with you.</p>
          <div className="hero__actions">
            <Link className="button button--primary" href="/courses">Explore courses <span aria-hidden="true">↗</span></Link>
            <a className="text-link" href="#how-it-works">How it works <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero__proof"><div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span><span>K</span></div><span>Built by students, for students</span></div>
        </div>

        <div className="hero-visual" aria-label="Example of a class discussion">
          <div className="hero-visual__halo" />
          <div className="floating-note floating-note--top"><span className="file-mark">PDF</span><span><b>Lecture 08 notes</b><small>CS 350 · shared 2h ago</small></span><span className="floating-note__arrow">↓</span></div>
          <article className="discussion-card">
            <div className="discussion-card__top"><span className="course-chip">CS 350</span><span className="online-status"><i /> 12 studying</span></div>
            <p className="discussion-card__label">QUESTION · 18 MIN AGO</p>
            <h2>Can someone explain how deadlocks work?</h2>
            <p className="discussion-card__body">I get the four conditions, but I’m still fuzzy on how they fit together in a real example.</p>
            <div className="discussion-card__reply"><span className="reply-avatar">r</span><div><b>riley chen</b><p>Think of it like a four-way standoff…</p></div><span className="reply-count">↳ 8</span></div>
            <div className="discussion-card__footer"><span>♡ &nbsp;24</span><span>◷ &nbsp;18 min ago</span><span className="reply-link">Join the conversation <span aria-hidden="true">→</span></span></div>
          </article>
          <div className="floating-note floating-note--bottom"><span className="note-avatar">m</span><span><b>That finally clicked</b><small>12 replies · MATH 314</small></span></div>
          <span className="hero-visual__caption">REAL STUDENTS. REAL COURSEWORK.</span>
        </div>
        <a className="scroll-cue" href="#courses">SCROLL TO EXPLORE <span aria-hidden="true">↓</span></a>
      </section>

      <section className="courses-section" id="courses">
        <div className="page-width">
          <div className="section-heading">
            <div><div className="eyebrow eyebrow--muted">A GOOD PLACE TO START</div><h2>Find your people<br />by course.</h2></div>
            <p>Jump into a class and see what your classmates are talking about.</p>
          </div>
          <div className="course-toolbar">
            <label className="course-search"><SearchIcon /><input data-course-search value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search courses" aria-label="Search courses" /><kbd>⌘ K</kbd></label>
          </div>
          <div className="course-grid" aria-live="polite">
            {previewCourses.map((course, index) => <Link href="/courses" className="course-card" key={course.id}>
              <span className={`course-card__icon ${courseColors[index]}`}>{courseInitials(course)}</span>
              <span className="course-card__copy">{course.code && <span className="course-card__code">{course.code}</span>}<b>{courseTitle(course)}</b>{course.description && <span className="course-card__meta">{course.description}</span>}</span>
              <span className="course-card__arrow" aria-hidden="true">↗</span>
            </Link>)}
            {previewCourses.length === 0 && <p className="empty-state">{courseStatusMessage(catalog)}</p>}
          </div>
          <Link className="browse-link" href="/courses">Browse all courses <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="steps-section page-width" id="how-it-works">
        <div className="steps-intro"><div className="eyebrow eyebrow--muted">SIMPLE AS THAT</div><h2>Class is better<br />when we share.</h2><p>Everything you need to make the most of every class, together.</p></div>
        <div className="steps-list">
          <article className="step"><span className="step__number">01</span><div><h3>Find your course</h3><p>Search by course code, subject code, or name. Your classmates are already there.</p></div><span className="step__icon" aria-hidden="true"><SearchIcon /></span></article>
          <article className="step"><span className="step__number">02</span><div><h3>Ask, share, discuss</h3><p>Post a question, drop in your notes, or share a resource that helped you.</p></div><span className="step__icon" aria-hidden="true">↗</span></article>
          <article className="step"><span className="step__number">03</span><div><h3>Figure it out together</h3><p>Get unstuck, trade perspectives, and make the semester a little easier.</p></div><span className="step__icon" aria-hidden="true">✳</span></article>
        </div>
      </section>

      <section className="join-banner page-width" id="join">
        <div><div className="eyebrow eyebrow--muted">YOUR CAMPUS, CONNECTED</div><h2>Good classes. Better together.</h2><p>Pull up a chair. Your course community is waiting.</p></div>
        <Link className="button button--primary" href="/auth/signup">Join Course Stack <span aria-hidden="true">↗</span></Link>
        <span className="join-banner__art" aria-hidden="true">cs<span>.</span></span>
      </section>
      {footer}
    </main>
  );
}

function SearchIcon() { return <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg>; }
