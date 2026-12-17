"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";

import TrafficLights from "./traffic-lights";

interface WindowCardProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  onCloseClick?: () => void;
}

const WindowCard: React.FC<WindowCardProps> = ({
  title = "julian@portfolio:~",
  children,
  className = "",
  onCloseClick,
}) => {
  // Yellow: "window shade" — rolls the card up into just its title bar.
  const [collapsed, setCollapsed] = useState(false);
  // Green: real browser fullscreen, like the macOS green button.
  const [isFullscreen, setIsFullscreen] = useState(false);
  const wiggle = useAnimationControls();

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        throw new Error("Fullscreen not supported");
      }
    } catch {
      // iPhone Safari (and some embedded browsers) can't fullscreen a page.
      // Give a playful wiggle so the button still visibly responds.
      wiggle.start({
        rotate: [0, -2, 2, -1.5, 1.5, 0],
        transition: { duration: 0.45 },
      });
    }
  };

  return (
    // MAIN WRAPPER
    <motion.div
      animate={wiggle}
      className={`
      relative z-10 w-full max-w-3xl
      rounded-xl overflow-hidden

      shadow-xl dark:shadow-[0_20px_60px_rgba(0,0,0,0.6)]

      border border-white/40 dark:border-white/10
      bg-white/30 dark:bg-slate-900/40
      backdrop-blur-xl
      transition-[background-color,border-color,box-shadow] duration-500
      ${className}
    `}
    >
      {/* HEADER BAR */}
      <div
        onDoubleClick={() => setCollapsed((c) => !c)}
        className="
        group
        bg-white/40 dark:bg-slate-900/50
        border-b border-gray-300/50 dark:border-white/10
        px-4 py-3
        flex items-center justify-between select-none
      "
      >
        {/* BUTTONS */}
        <TrafficLights
          onClose={onCloseClick}
          onMinimize={() => setCollapsed((c) => !c)}
          onMaximize={toggleFullscreen}
          maximized={isFullscreen}
          closeLabel="Close"
          minimizeLabel={collapsed ? "Expand" : "Minimize"}
          maximizeLabel={isFullscreen ? "Exit full screen" : "Full screen"}
        />

        {/* TITLE */}
        <div
          className="
          font-mono text-xs md:text-sm
          text-gray-700 dark:text-gray-300
          font-medium tracking-wide select-none
          flex items-center gap-2
        "
        >
          <span className="opacity-70">📁</span>
          {title}
        </div>

        <div className="w-12"></div>
      </div>

      {/* CONTENT BODY */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div
              className="
              bg-transparent
              p-12 flex flex-col items-center justify-center min-h-[400px]
            "
            >
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default WindowCard;
