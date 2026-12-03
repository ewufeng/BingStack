import { cacheLife } from "next/cache";
import Link from "next/link";

export default async function Footer() {
  "use cache";
  cacheLife("hours");

  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Link className="brand" href="/">
            <span className="brand__mark" aria-hidden="true"><i /><i /><i /></span>
            <span className="brand__word">course<span>stack</span></span>
          </Link>
          <p className="site-footer__tagline">A little more connected, one class at a time.</p>
        </div>
        <nav className="site-footer__links" aria-label="Footer navigation">
          <Link href="/courses">Courses</Link>
          <Link href="/#how-it-works">About</Link>
          <a href="mailto:hello@coursestack.app">Get in touch</a>
        </nav>
        <p className="site-footer__copyright">© {currentYear} Course Stack · Binghamton, NY</p>
      </div>
    </footer>
  );
}
