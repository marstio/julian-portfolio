import React from "react";

// Two-tone "sticker" icons (style A3): an outline color plus one grey fill,
// with a hard offset shadow. Colors come from the --sticker-* CSS variables
// in globals.css, which flip for dark mode, so these work in both themes.
//
// Outline thickness lives here: raise or lower these to taste.
const OUTLINE = 2.6; // main shapes
const DETAIL = 2.2; // inner lines (card text, flaps, brackets)
const FINE = 1.6; // tiny bits (smiles)

const INK = "var(--sticker-ink)";
const FILL = "var(--sticker-fill)";
const PAPER = "var(--sticker-paper)";

type IconProps = { className?: string };

function Sticker({
  className = "",
  children,
}: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={`sticker ${className}`}
      fill="none"
      style={{ stroke: INK }}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {children}
    </svg>
  );
}

// ---- Home card apps ----------------------------------------------------

export function AboutSticker({ className }: IconProps) {
  return (
    <Sticker className={className}>
      <g transform="rotate(-6 32 32)">
        <rect x="7" y="13" width="50" height="40" rx="8" style={{ fill: PAPER }} strokeWidth={OUTLINE} />
        <path d="M7 25v-4a8 8 0 0 1 8-8h34a8 8 0 0 1 8 8v4z" style={{ fill: FILL }} strokeWidth={OUTLINE} />
        <circle cx="22" cy="38.5" r="8.5" style={{ fill: FILL }} strokeWidth={DETAIL} />
        <circle cx="19.3" cy="37" r="1.3" style={{ fill: INK, stroke: "none" }} />
        <circle cx="24.7" cy="37" r="1.3" style={{ fill: INK, stroke: "none" }} />
        <path d="M19 41q3 2.6 6 0" fill="none" strokeWidth={FINE} />
        <path d="M36 35h13M36 42h9" strokeWidth={OUTLINE} />
      </g>
    </Sticker>
  );
}

export function WorkSticker({ className }: IconProps) {
  return (
    <Sticker className={className}>
      <g transform="rotate(4 32 32)">
        <path d="M24 19v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" fill="none" strokeWidth={OUTLINE} />
        <rect x="7" y="19" width="50" height="34" rx="8" style={{ fill: FILL }} strokeWidth={OUTLINE} />
        <path d="M7 33h50" strokeWidth={OUTLINE} />
        <rect x="26" y="28.5" width="12" height="9" rx="2.5" style={{ fill: PAPER }} strokeWidth={DETAIL} />
        <path d="M13 24h6" style={{ stroke: PAPER }} strokeWidth={DETAIL} opacity={0.9} />
      </g>
      <path
        d="M55 5l1.8 4.2L61 11l-4.2 1.8L55 17l-1.8-4.2L49 11l4.2-1.8z"
        style={{ fill: PAPER }}
        strokeWidth={FINE}
      />
    </Sticker>
  );
}

export function ProjectsSticker({ className }: IconProps) {
  return (
    <Sticker className={className}>
      <g transform="rotate(-3 32 32)">
        <path
          d="M7 19a5 5 0 0 1 5-5h12l5 5h23a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5z"
          style={{ fill: FILL }}
          strokeWidth={OUTLINE}
        />
        <rect x="15" y="11" width="32" height="24" rx="3" style={{ fill: PAPER }} strokeWidth={DETAIL} transform="rotate(6 31 23)" />
        <path d="M7 29h50v19a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5z" style={{ fill: FILL }} strokeWidth={OUTLINE} />
        <path d="M27 36l-4.5 4.5L27 45M37 36l4.5 4.5L37 45" fill="none" strokeWidth={DETAIL} />
      </g>
    </Sticker>
  );
}

export function ContactSticker({ className }: IconProps) {
  return (
    <Sticker className={className}>
      <g transform="rotate(5 32 32)">
        <rect x="7" y="15" width="50" height="36" rx="7" style={{ fill: PAPER }} strokeWidth={OUTLINE} />
        <path d="M9 18l23 18 23-18" fill="none" strokeWidth={OUTLINE} />
        <path
          d="M32 47c-6.5-4-9.5-7.2-9.5-10.6a4.6 4.6 0 0 1 9.5-1.8 4.6 4.6 0 0 1 9.5 1.8c0 3.4-3 6.6-9.5 10.6z"
          style={{ fill: FILL }}
          strokeWidth={DETAIL}
        />
      </g>
    </Sticker>
  );
}

// ---- About window section headings --------------------------------------

export function GradCapSticker({ className }: IconProps) {
  return (
    <Sticker className={className}>
      <g transform="rotate(-6 32 32)">
        {/* cap base */}
        <path d="M16 28v11c0 5 7 8 16 8s16-3 16-8V28" style={{ fill: FILL }} strokeWidth={OUTLINE} />
        {/* board */}
        <path d="M32 12l26 12-26 12L6 24z" style={{ fill: PAPER }} strokeWidth={OUTLINE} />
        {/* tassel */}
        <path d="M32 24l18 6v11" fill="none" strokeWidth={DETAIL} />
        <circle cx="50" cy="44" r="3" style={{ fill: FILL }} strokeWidth={DETAIL} />
      </g>
    </Sticker>
  );
}

export function CodeSticker({ className }: IconProps) {
  return (
    <Sticker className={className}>
      <g transform="rotate(4 32 32)">
        <rect x="7" y="12" width="50" height="40" rx="7" style={{ fill: PAPER }} strokeWidth={OUTLINE} />
        <path d="M7 23v-4a7 7 0 0 1 7-7h36a7 7 0 0 1 7 7v4z" style={{ fill: FILL }} strokeWidth={OUTLINE} />
        <circle cx="14" cy="17.5" r="1.4" style={{ fill: INK, stroke: "none" }} />
        <circle cx="19" cy="17.5" r="1.4" style={{ fill: INK, stroke: "none" }} />
        <path d="M24 31l-6 6 6 6M40 31l6 6-6 6M35 29l-6 16" fill="none" strokeWidth={DETAIL} />
      </g>
    </Sticker>
  );
}

export function GamepadSticker({ className }: IconProps) {
  return (
    <Sticker className={className}>
      <g transform="rotate(-5 32 32)">
        <path
          d="M18 20h28a14 14 0 0 1 13.5 10.5l3 12a7 7 0 0 1-12 6l-5-6H23.5l-5 6a7 7 0 0 1-12-6l3-12A14 14 0 0 1 18 20z"
          style={{ fill: FILL }}
          strokeWidth={OUTLINE}
        />
        <path d="M19 27v10M14 32h10" fill="none" strokeWidth={DETAIL} />
        <circle cx="43" cy="29.5" r="2.8" style={{ fill: PAPER }} strokeWidth={FINE} />
        <circle cx="49.5" cy="34.5" r="2.8" style={{ fill: PAPER }} strokeWidth={FINE} />
      </g>
    </Sticker>
  );
}
