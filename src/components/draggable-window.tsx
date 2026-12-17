"use client";

import React, { useRef, useState } from "react";
import { motion, useDragControls, useMotionValue } from "framer-motion";

import TrafficLights from "./traffic-lights";
import { useIsMobile } from "./use-is-mobile";

interface DraggableWindowProps {
  title: string;
  onClose: () => void;
  // Yellow button. Falls back to onClose when not provided.
  onMinimize?: () => void;
  // Called on any pointer press inside the window, to bring it to the front.
  onFocus?: () => void;
  minimized?: boolean;
  zIndex?: number;
  // Small offset (0, 1, 2, ...) so windows opened together don't stack exactly.
  cascade?: number;
  children?: React.ReactNode;
  constraintsRef?: React.RefObject<HTMLElement | null>;
  fixedContent?: React.ReactNode;
  // Control the exact width of each window individually!
  maxWidth?: number;
  initialTop?: string;
}

const CASCADE_STEP = 28; // px
const springy = { type: "spring", bounce: 0.2, duration: 0.5 } as const;

export default function DraggableWindow({
  title,
  onClose,
  onMinimize,
  onFocus,
  minimized = false,
  zIndex = 60,
  cascade = 0,
  children,
  constraintsRef,
  fixedContent,
  maxWidth = 850, // Defaults to 850px if you don't specify one
  initialTop = "10vh",
}: DraggableWindowProps) {
  const isMobile = useIsMobile();
  const [maximized, setMaximized] = useState(false);

  // Keep the live drag offset in motion values. When maximizing, fold the
  // offset into the normal position so the bounds transition has no competing
  // drag transform. This also lets restore animate back to the dragged spot.
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const savedOffset = useRef({ x: 0, y: 0 });
  const dragControls = useDragControls();

  const toggleMaximize = () => {
    if (!isMobile) {
      if (!maximized) {
        savedOffset.current.x += x.get();
        savedOffset.current.y += y.get();
        x.set(0);
        y.set(0);
      }
    }
    setMaximized((m) => !m);
  };

  const canDrag = !isMobile && !maximized;
  const offset = cascade * CASCADE_STEP;

  // Desktop: maximized fills the page with a small margin; otherwise the
  // window is centered (plus the cascade offset).
  const desktopStyle: React.CSSProperties = maximized
    ? {
        position: "fixed",
        top: 12,
        left: 12,
        width: "calc(100vw - 24px)",
        height: "calc(100dvh - 24px)",
      }
    : {
        position: "absolute",
        width: `min(90vw, ${maxWidth}px)`,
        top: `calc(${initialTop} + ${offset + savedOffset.current.y}px)`,
        left: `calc(50vw - min(45vw, ${maxWidth / 2}px) + ${offset + savedOffset.current.x}px)`,
      };

  // Animations stay cheap on purpose: the window has a backdrop blur, and
  // scaling/zooming a blurred layer makes the browser re-blur every frame
  // (that's what felt laggy). Desktop only fades, like the original; mobile
  // sheets slide, like the original.
  //
  // Minimize keeps the window mounted (so scroll position and opened drawers
  // survive) but sets visibility:hidden once faded out, so a minimized
  // window costs nothing to draw.
  const shown = isMobile
    ? { opacity: 1, y: 0, visibility: "visible" as const }
    : { opacity: 1, visibility: "visible" as const };
  const hidden = isMobile
    ? { opacity: 0, y: "100%", transitionEnd: { visibility: "hidden" as const } }
    : { opacity: 0, transitionEnd: { visibility: "hidden" as const } };
  const enterExit = isMobile ? { opacity: 0, y: "100%" } : { opacity: 0 };
  const transition = isMobile
    ? springy
    : { duration: minimized ? 0.18 : 0.25, ease: "easeOut" as const };

  return (
    <motion.div
      drag={canDrag}
      dragListener={false}
      dragControls={dragControls}
      dragMomentum={false}
      dragConstraints={constraintsRef}
      dragElastic={0}
      onPointerDownCapture={onFocus}
      initial={enterExit}
      animate={minimized ? hidden : shown}
      exit={enterExit}
      transition={transition}
      aria-hidden={minimized || undefined}
      inert={minimized}
      role="dialog"
      aria-label={title}
      className={`
        flex flex-col overflow-hidden border border-white/40 dark:border-white/20
        bg-white/30 dark:bg-slate-900/40 backdrop-blur-xl shadow-2xl dark:shadow-[0_20px_60px_rgba(0,0,0,0.8)]
        ${minimized ? "pointer-events-none" : ""}
        ${
          isMobile
            ? `fixed inset-x-0 bottom-0 w-full transition-[height,border-radius] duration-300 ${
                maximized ? "h-[100dvh] rounded-none" : "h-[85dvh] rounded-t-3xl rounded-b-none"
              }`
            : `transition-[top,left,width,height] duration-300 ease-out motion-reduce:transition-none ${
                maximized ? "rounded-xl" : "absolute rounded-xl"
              }`
        }
      `}
      style={{
        zIndex,
        ...(isMobile ? {} : { x, y, ...desktopStyle }),
      }}
    >
      {/* HEADER BAR — the only part you can drag the window by */}
      <div
        onPointerDown={(e) => {
          if (canDrag) dragControls.start(e);
        }}
        onDoubleClick={toggleMaximize}
        className={`
        group relative bg-white/40 dark:bg-slate-900/60 border-b border-gray-300/50 dark:border-white/10 px-4 py-3 flex items-center justify-between select-none touch-none
        ${canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-default"}
      `}
      >
        <TrafficLights
          onClose={onClose}
          onMinimize={onMinimize ?? onClose}
          onMaximize={toggleMaximize}
          maximized={maximized}
        />

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-20 md:px-16">
          <span className="block w-full truncate text-center font-mono text-[11px] md:text-sm text-gray-700 dark:text-gray-300 font-medium tracking-wide">
            {title}
          </span>
        </div>

        <div className="w-12"></div>
      </div>

      {/* CONTENT BODY WRAPPER */}
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* FIXED HEADER */}
        {fixedContent && (
          <div className="px-6 md:px-8 pt-6 md:pt-8 shrink-0 cursor-auto">
            {fixedContent}
            <hr className="mt-6 border-gray-300/50 dark:border-white/10" />
          </div>
        )}

        {/* SCROLLABLE BODY */}
        <div
          className={`
          overflow-y-auto cursor-auto text-gray-800 dark:text-gray-200
          [&::-webkit-scrollbar]:w-2
          [&::-webkit-scrollbar-track]:bg-transparent
          [&::-webkit-scrollbar-thumb]:bg-gray-300/80 dark:[&::-webkit-scrollbar-thumb]:bg-gray-600/80
          [&::-webkit-scrollbar-thumb]:rounded-full
          ${fixedContent ? "p-6 md:p-8 pt-6" : "p-6 md:p-8"}
          ${isMobile ? "flex-1 min-h-0 pb-16" : maximized ? "flex-1 min-h-0" : "max-h-[65vh]"}
        `}
        >
          {children}
        </div>
      </div>
    </motion.div>
  );
}
