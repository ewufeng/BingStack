import type { SearchIconProps } from "../../lib/types";

export default function SearchIcon({ className = "search-icon" }: SearchIconProps) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 4 4" />
    </svg>
  );
}
