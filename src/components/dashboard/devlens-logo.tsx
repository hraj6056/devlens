/**
 * DevLens mark — rounded square with a "D" pathway and a blue "L" focal lens.
 * Theme-adaptive: the square + "D" follow the theme (card bg, --fg stroke) so the
 * D reads in light and dark; the "L" is the brand blue. (The favicon /logo.svg is
 * a fixed dark variant since favicons can't use CSS vars.)
 */
export function DevLensLogo({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      <rect width="32" height="32" rx="6" fill="var(--card)" stroke="var(--line)" strokeWidth="1" />
      <path
        d="M9 8V24H15C19.4183 24 23 20.4183 23 16C23 11.5817 19.4183 8 15 8H9Z"
        stroke="var(--fg)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M12 13V19H18"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
