/*
  WebAuth logo: a score ring three-quarters closed, with an orchid dot in the
  missing quarter (the part that still needs fixing), plus the Plex Sans
  wordmark. The ring takes the text colour, so it works on paper and, later,
  on dark app screens. Keep the dot orchid; it is the only colour in the mark.
*/

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M16 5 A11 11 0 1 1 5 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
      />
      <circle cx="8.2" cy="8.2" r="2.75" fill="var(--color-accent)" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-[0.4em] font-semibold tracking-[-0.01em] ${className}`}
    >
      <LogoMark className="size-[1.15em]" />
      WebAuth
    </span>
  );
}
