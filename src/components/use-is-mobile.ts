"use client";

import { useSyncExternalStore } from "react";

// Matches Tailwind's `md` breakpoint: below 768px the site uses the
// single-window bottom-sheet layout instead of draggable desktop windows.
const QUERY = "(max-width: 767px)";

const subscribe = (onChange: () => void) => {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};

// Read synchronously, so a window that opens on a phone renders as a sheet
// from its very first frame (instead of flashing the desktop layout first).
// The server snapshot is `false`; React reconciles it after hydration.
export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
