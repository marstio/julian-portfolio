"use client";

import React from "react";

interface TrafficLightsProps {
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  // Swaps the green button's glyph to "restore" arrows.
  maximized?: boolean;
  closeLabel?: string;
  minimizeLabel?: string;
  maximizeLabel?: string;
}

// Glyphs are revealed on hover for desktop (the parent needs the `group`
// class) and always shown on touch screens, where hover doesn't exist.
const glyph =
  "opacity-70 md:opacity-0 text-black/70 transition-opacity duration-200 md:group-hover:opacity-90";

// The dots stay small visually; the ::after pseudo-element widens the
// tap target so they're easy to hit on phones.
const dot =
  "relative w-3.5 h-3.5 md:w-3 md:h-3 rounded-full border border-black/10 shadow-sm flex items-center justify-center hover:brightness-90 active:brightness-75 transition-[filter] after:absolute after:-inset-2 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500";

// Stops the header's drag gesture from starting when a button is pressed.
const stop = (e: React.PointerEvent) => e.stopPropagation();

export default function TrafficLights({
  onClose,
  onMinimize,
  onMaximize,
  maximized = false,
  closeLabel = "Close window",
  minimizeLabel = "Minimize window",
  maximizeLabel,
}: TrafficLightsProps) {
  const greenLabel =
    maximizeLabel ?? (maximized ? "Restore window" : "Maximize window");

  return (
    <div className="flex gap-2.5 md:gap-2 z-10">
      <button
        type="button"
        onClick={onClose}
        onPointerDown={stop}
        title={closeLabel}
        aria-label={closeLabel}
        className={`${dot} bg-rose-400 dark:bg-rose-500`}
      >
        <svg
          viewBox="0 0 10 10"
          className={`h-1.5 w-1.5 ${glyph}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M1.5 2.5l6 6M7.5 2.5L1.5 8.5" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onMinimize}
        onPointerDown={stop}
        title={minimizeLabel}
        aria-label={minimizeLabel}
        className={`${dot} bg-amber-400 dark:bg-amber-500`}
      >
        <svg
          viewBox="0 0 10 10"
          className={`h-2 w-2 ${glyph}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M1.9 5.3h6.2" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onMaximize}
        onPointerDown={stop}
        title={greenLabel}
        aria-label={greenLabel}
        className={`${dot} bg-emerald-400 dark:bg-emerald-500`}
      >
        <svg
          viewBox="0 0 10 10"
          className={`h-2 w-2 ${glyph}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {maximized ? (
            // Arrows pointing inward: "restore"
            <>
              <path d="M8 4.5H5.5V2" />
              <path d="M2 5.5h2.5V8" />
            </>
          ) : (
            // Arrows pointing outward: "maximize"
            <>
              <path d="M5.5 2h2.5v2.5" />
              <path d="M4.5 8H2V5.5" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
