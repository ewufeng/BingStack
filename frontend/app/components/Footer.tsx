import Link from "next/link";

export default function Footer() {
  return (
    <footer className="grid min-h-[172px] grid-cols-[1fr_1.3fr_1fr] items-center gap-x-[25px] gap-y-[17px] bg-[var(--dark)] px-[max(48px,calc((100%_-_1120px)_/_2))] py-[42px] text-[var(--dark-soft)] max-[900px]:px-[35px] max-[650px]:flex max-[650px]:flex-wrap max-[650px]:gap-[19px] max-[650px]:px-[22px] max-[650px]:py-[34px]">
      <Link className="col-[1] row-[1] inline-flex items-center gap-[10px] text-lg font-bold tracking-[-1px] text-white max-[650px]:w-full" href="/">
        <span className="flex h-[22px] w-[22px] skew-[-18deg] items-end gap-[3px]"><span className="h-[11px] w-[5px] rounded-[2px_2px_1px_1px] bg-white opacity-[.45]" /><span className="h-[17px] w-[5px] rounded-[2px_2px_1px_1px] bg-white opacity-[.72]" /><span className="h-[22px] w-[5px] rounded-[2px_2px_1px_1px] bg-white" /></span>
        <span>course<span className="font-normal text-[#898989]">stack</span></span>
      </Link>
      <span className="col-[1] row-[2] text-[10px] max-[650px]:order-2 max-[650px]:w-full">A little more connected, one class at a time.</span>
      <div className="col-[2] row-[1/span_2] flex justify-center gap-[27px] text-[10px] max-[650px]:order-1 max-[650px]:justify-start max-[650px]:gap-[19px]">
        <Link className="hover:text-white" href="/courses">Courses</Link>
        <Link className="hover:text-white" href="/#how-it-works">About</Link>
        <a className="hover:text-white" href="mailto:hello@coursestack.app">Get in touch</a>
      </div>
      <span className="col-[3] row-[1/span_2] justify-self-end text-[9px] max-[650px]:order-3 max-[650px]:w-full">© 2025 Course Stack · Binghamton, NY</span>
    </footer>
  );
}
