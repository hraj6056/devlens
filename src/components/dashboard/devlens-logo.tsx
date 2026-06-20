/**
 * DevLens mark — a technical reticle around a "D" pathway with a blue "L" focal
 * lens. Colors use theme tokens (not the source's hardcoded hex) so it renders
 * in both light and dark themes.
 */
export function DevLensLogo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden>
      {/* Outer technical border reticle */}
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="6"
        stroke="var(--line)"
        strokeWidth="1.5"
        strokeDasharray="4 2"
      />
      {/* The 'D' pathway */}
      <path
        d="M10 9V23H16C19.866 23 23 19.866 23 16C23 12.134 19.866 9 16 9H10Z"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* The 'L' focal lens accent */}
      <path
        d="M13 14V20H19"
        stroke="var(--primary)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Center optics dot */}
      <circle cx="16" cy="16" r="1.5" fill="var(--primary)" />
    </svg>
  );
}
