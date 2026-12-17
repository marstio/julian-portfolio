"use client";

import { AnimatePresence, motion } from "framer-motion"; // <-- Added motion here
import React, { useState, useEffect, useRef } from "react";

import WavifyBackground from "../components/wavify";
import TypewriterText from "../components/typewriter";
import StarfieldLayers from "../components/starfield";
import WindowCard from "../components/windowcard";
import { ThemeToggle } from "../components/theme-toggle";
import DaySkyElements from "../components/day-sky-elements";
import Dock from "../components/dock";
import DraggableWindow from "../components/draggable-window";
import { useSound } from "../components/sound-provider";
import { useIsMobile } from "../components/use-is-mobile";
import {
  AboutSticker,
  WorkSticker,
  ProjectsSticker,
  ContactSticker,
  GradCapSticker,
  CodeSticker,
  GamepadSticker,
} from "../components/sticker-icons";
const blurDataUrl =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPjxyZWN0IHdpZHRoPSI4IiBoZWlnaHQ9IjgiIGZpbGw9IiNlMmU4ZjAiLz48L3N2Zz4=";

// A simple auto-playing carousel component
import Image from "next/image";

// A tiny inline 8x8 pixel grey/blue gradient that acts as the instant CSS placeholder

const ImageCarousel = ({ images }: { images: string[] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 4000); // Changes image every 4 seconds
    return () => clearInterval(timer);
  }, [images.length]);

  return (
    <div className="relative w-full h-full overflow-hidden rounded-lg border border-gray-300 dark:border-white/10 shadow-sm group min-h-[150px] md:min-h-0 aspect-video">
      {images.map((src, index) => (
        <div
          key={src}
          className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
            index === currentIndex ? "opacity-100 z-10" : "opacity-0 z-0"
          }`}
        >
          <Image
            src={src}
            alt="Carousel slide"
            fill
            priority={index === 0} // Instantly pre-loads ONLY the first image of the carousel
            placeholder="blur"
            blurDataURL={blurDataUrl}
            sizes="(max-width: 768px) 100vw, 300px"
            className="object-cover"
          />
        </div>
      ))}
      <div className="absolute bottom-2 left-0 right-0 z-20 flex justify-center gap-1.5">
        {images.map((_, idx) => (
          <div
            key={idx}
            className={`w-1.5 h-1.5 rounded-full transition-all ${
              idx === currentIndex ? "bg-white w-3" : "bg-white/50"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

// App windows use their name as id ("about", "work", ...). Image previews get
// ids like "preview:/images/foo.png" so several can be open at once too.
const isPreviewId = (id: string) => id.startsWith("preview:");

type WindowState = {
  stack: string[]; // open windows, back to front (last = on top)
  minimized: string[];
  cascade: Record<string, number>; // per-window offset step
};

const fileNameFromPath = (path: string) =>
  path.split("/").pop() ?? path;

export default function Home() {
  const [showSubtitle, setShowSubtitle] = useState(false);
  const [windows, setWindows] = useState<WindowState>({
    stack: [],
    minimized: [],
    cascade: {},
  });
  const [previews, setPreviews] = useState<
    Record<string, { src: string; title: string }>
  >({});
  const isMobile = useIsMobile();
  const [emailCopied, setEmailCopied] = useState(false);
  const [showMobileNotice, setShowMobileNotice] = useState(true);

  // NEW: State for tracking which project's inline drawer is open
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  const [greetingStep, setGreetingStep] = useState(0);
  const { playSound } = useSound();

  const constraintsRef = useRef<HTMLElement>(null);

  // ---- Window manager ----------------------------------------------------
  // Desktop: any number of windows, each draggable, click to bring to front.
  // Mobile: one app window at a time (bottom sheet); a preview can sit on top.
  const openWindow = (id: string) => {
    setWindows((w) => {
      let stack: string[];
      if (isMobile) {
        stack = isPreviewId(id)
          ? [...w.stack.filter((x) => !isPreviewId(x)), id]
          : [id];
      } else {
        stack = [...w.stack.filter((x) => x !== id), id];
      }
      const minimized = w.minimized.filter((x) => x !== id);
      const visibleBefore = w.stack.filter(
        (x) => x !== id && !minimized.includes(x),
      ).length;
      const cascade =
        id in w.cascade
          ? w.cascade
          : { ...w.cascade, [id]: visibleBefore % 5 };
      return { stack, minimized, cascade };
    });
  };

  const closeWindow = (id: string) => {
    setWindows((w) => {
      const cascade = { ...w.cascade };
      delete cascade[id];
      return {
        stack: w.stack.filter((x) => x !== id),
        minimized: w.minimized.filter((x) => x !== id),
        cascade,
      };
    });
    if (isPreviewId(id)) {
      setPreviews((p) => {
        const next = { ...p };
        delete next[id];
        return next;
      });
    }
  };

  // App windows minimize back into their icon on the home card (the dot
  // under the icon shows it's still open). Image previews have no icon to
  // go back to, so minimizing one just closes it.
  const minimizeWindow = (id: string) => {
    if (isPreviewId(id)) return closeWindow(id);
    setWindows((w) =>
      w.minimized.includes(id) ? w : { ...w, minimized: [...w.minimized, id] },
    );
  };

  const focusWindow = (id: string) => {
    setWindows((w) =>
      w.stack[w.stack.length - 1] === id
        ? w
        : { ...w, stack: [...w.stack.filter((x) => x !== id), id] },
    );
  };

  const openPreview = (src: string, title: string) => {
    const id = `preview:${src}`;
    setPreviews((p) => ({ ...p, [id]: { src, title } }));
    openWindow(id);
  };

  // "Show desktop": pressing the empty sky/starfield hides every window so the
  // home card's icons are reachable again (windows easily cover them).
  // App windows are minimized (their icon dot stays; click to restore) and
  // image previews are closed.
  const showDesktop = () => {
    setWindows((w) => {
      if (w.stack.every((id) => w.minimized.includes(id))) return w;
      const stack = w.stack.filter((id) => !isPreviewId(id));
      return { ...w, stack, minimized: [...stack] };
    });
    setPreviews({});
  };

  // Uses pointerdown, not click: releasing a window drag over the sky would
  // otherwise fire a click on the background and hide everything.
  const handleBackgroundPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).dataset.desktop !== undefined) showDesktop();
  };

  const isOpen = (id: string) => windows.stack.includes(id);

  // Shared props for every DraggableWindow.
  const windowProps = (id: string) => ({
    onClose: () => closeWindow(id),
    onMinimize: () => minimizeWindow(id),
    onFocus: () => focusWindow(id),
    minimized: windows.minimized.includes(id),
    zIndex: 60 + windows.stack.indexOf(id),
    cascade: windows.cascade[id] ?? 0,
    constraintsRef,
  });

  // Clicking "Julian." in the greeting opens the about window. The greeting
  // is injected as HTML by the typewriter, so we catch the click on the
  // wrapper and check whether it landed on the name.
  const handleGreetingTextClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest(".julian-name")) {
      openWindow("about");
    }
  };

  const accentText = "color: #f59300;";
  const nameSpan = `<span class="julian-name hover:opacity-50 transition-opacity duration-300 ease-in-out cursor-pointer">Julian.</span>`;
  const greetingMessages = [
    `hi! <span style="${accentText}">i'm ${nameSpan}</span>`,
    `Hey... <span style="${accentText}">Stop</span> that!`,
    `<span style="${accentText}">Seriously</span>.`,
    `That's not very <span style="${accentText}">nice</span> :(`,
    `This is <span style="${accentText}">awkward</span>.`,
    `Hi again... <span style="${accentText}">I'm ${nameSpan}</span>`,
  ];

  const handleGreetingClick = () => {
    setGreetingStep((current) =>
      Math.min(current + 1, greetingMessages.length - 1),
    );
  };

  const contactEmail = "julian.gabramirez.04@gmail.com";

  const copyContactEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 1800);
    } catch {
      setEmailCopied(false);
    }
  };

  const handleMascotHover = () => {
    playSound("/sounds/squeak.wav", 0.7);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSubtitle(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const renderAppIcon = (name: string, IconComponent: any) => (
    <button
      type="button"
      onClick={() => openWindow(name)}
      aria-label={`Open ${name}`}
      className={`group app-icon app-icon-${name} relative flex flex-col items-center gap-2 cursor-pointer focus:outline-none`}
    >
      <div className="w-14 h-14 md:w-16 md:h-16 flex items-center justify-center rounded-2xl transition-transform duration-200 group-hover:-translate-y-0.5 group-focus-visible:ring-2 group-focus-visible:ring-sky-500">
        <IconComponent className="w-full h-full" />
      </div>

      <span className="font-mono text-xs md:text-sm text-slate-700 dark:text-slate-300 bg-white/30 dark:bg-black/30 px-2 py-0.5 rounded-md backdrop-blur-sm transition-opacity">
        {name}
      </span>

      {/* "Running" dot, like the macOS dock: shows the window is open or minimized */}
      <span
        aria-hidden
        className={`absolute -bottom-2.5 h-1.5 w-1.5 rounded-full transition-all duration-300 ${
          name === "about"
            ? "bg-sky-500 dark:bg-sky-400"
            : name === "work"
              ? "bg-amber-500 dark:bg-amber-400"
              : name === "projects"
                ? "bg-emerald-500 dark:bg-emerald-400"
                : "bg-rose-500 dark:bg-rose-400"
        } ${
          isOpen(name) ? "opacity-80 scale-100" : "opacity-0 scale-0"
        }`}
      />
    </button>
  );

  const shortenFileNameForMobile = (fileName: string) => {
    const lastDotIndex = fileName.lastIndexOf(".");
    const hasExtension = lastDotIndex > 0 && lastDotIndex < fileName.length - 1;

    if (!hasExtension) {
      return fileName.length > 14 ? `${fileName.slice(0, 12)}..` : fileName;
    }

    const name = fileName.slice(0, lastDotIndex);
    const extension = fileName.slice(lastDotIndex);

    if (name.length <= 12) return fileName;
    return `${name.slice(0, 10)}..${extension}`;
  };

  const ImageAttachmentBadge = ({
    src,
    title,
  }: {
    src: string;
    title: string;
  }) => {
    const mobileTitle = shortenFileNameForMobile(title);

    return (
      <button
        onClick={() => openPreview(src, title)}
        title={title}
        className="flex max-w-full items-center gap-2 px-2.5 sm:px-3 py-1.5 bg-black/5 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded text-[11px] sm:text-xs font-mono hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-rose-500 shrink-0"
        >
          <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
        <span className="sm:hidden block max-w-[120px] truncate">
          {mobileTitle}
        </span>
        <span className="hidden sm:block">{title}</span>
      </button>
    );
  };

  // NEW: Helper function to render the inline drawer toggle button
  const renderCommandToggle = (projectId: string) => (
    <button
      onClick={() =>
        setExpandedProject((prev) => (prev === projectId ? null : projectId))
      }
      className="mt-3 flex items-center gap-2 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:opacity-70 transition-opacity"
    >
      <span className="text-gray-400 dark:text-gray-500">{">"}</span>{" "}
      ./show_assets.sh {projectId}
      <span className="text-gray-400 dark:text-gray-500 ml-1">
        {expandedProject === projectId ? "[-]" : "[+]"}
      </span>
    </button>
  );

  // Helper function to render the expandable image grid
  const renderProjectAssets = (projectId: string, images: string[]) => (
    <AnimatePresence>
      {expandedProject === projectId && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="overflow-hidden"
        >
          <div className="mt-3 p-3 bg-black/5 dark:bg-black/40 border border-gray-300 dark:border-white/10 rounded-md grid grid-cols-1 sm:grid-cols-2 gap-3">
            {images.map((img, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => openPreview(img, fileNameFromPath(img))}
                aria-label={`Open ${fileNameFromPath(img)}`}
                className="relative overflow-hidden rounded border border-gray-300 dark:border-white/10 shadow-sm bg-gray-200 dark:bg-slate-800 aspect-video focus-visible:outline-2 focus-visible:outline-sky-500"
              >
                <Image
                  src={img}
                  alt={`Project asset ${idx + 1}`}
                  fill
                  placeholder="blur"
                  blurDataURL={blurDataUrl}
                  sizes="(max-width: 640px) 100vw, 400px"
                  className={`object-cover hover:scale-105 transition-transform duration-500 cursor-pointer ${
                    projectId === "dlsu-workshop" &&
                    (img.endsWith("/dlsu.jpg") ||
                      img.endsWith("/dlsu3.jpg") ||
                      img.endsWith("/dlsu4.jpg"))
                      ? "object-[50%_70%]"
                      : projectId === "dlsu-workshop"
                        ? "object-bottom"
                        : ""
                  }`}
                />
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return (
    <main
      ref={constraintsRef}
      data-desktop
      onPointerDown={handleBackgroundPointerDown}
      className="relative w-full h-[100dvh] overflow-hidden bg-[#d0efff] dark:bg-[#0f172a] transition-colors duration-500 ease-in-out flex flex-col justify-center items-center"
    >
      <div className="absolute top-4 left-4 z-50">
        <ThemeToggle />
      </div>

      <div className="absolute inset-0 z-0 opacity-100 dark:opacity-0 transition-opacity duration-250 pointer-events-none">
        <DaySkyElements />
      </div>
      <div className="absolute inset-0 z-0 opacity-0 dark:opacity-100 transition-opacity duration-250 pointer-events-none">
        <StarfieldLayers />
      </div>

      <div data-desktop className="px-4 w-full flex justify-center pb-20 z-10">
        <WindowCard
          className="transition-colors duration-250"
          onCloseClick={handleGreetingClick}
        >
          <div onClick={handleGreetingTextClick}>
          <TypewriterText
            key={greetingStep}
            texts={[greetingMessages[greetingStep]]}
            loop={false}
            speed={70}
            delay={2000}
            className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 text-center text-black dark:text-white font-sans transition-colors duration-200 ease-linear"
          />
          </div>

          <div
            className={`text-center font-mono text-xs md:text-sm text-slate-600 dark:text-slate-400 transition-opacity duration-1000 ease-in-out ${showSubtitle ? "opacity-100" : "opacity-0"}`}
          >
            developer &nbsp;•&nbsp; data scientist &nbsp;•&nbsp; researcher
          </div>

          <div
            className={`flex gap-6 md:gap-10 mt-10 justify-center transition-all duration-1000 delay-300 ease-out ${showSubtitle ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
          >
            {renderAppIcon("about", AboutSticker)}
            {renderAppIcon("work", WorkSticker)}
            {renderAppIcon("projects", ProjectsSticker)}
            {renderAppIcon("contact", ContactSticker)}
          </div>
        </WindowCard>
      </div>

      <Dock />

      <div className="absolute bottom-0 left-0 w-full z-0 pointer-events-none">
        <WavifyBackground />
      </div>

      {showMobileNotice && (
        <div className="fixed inset-x-0 bottom-0 z-[80] flex justify-center px-4 pb-4 md:hidden pointer-events-none">
          <div className="pointer-events-auto w-full max-w-md overflow-hidden rounded-[24px] border border-white/30 bg-white/18 text-slate-100 shadow-[0_18px_60px_rgba(15,23,42,0.28)] backdrop-blur-3xl">
            <div className="h-1 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
            <div className="flex items-start gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold tracking-tight text-slate-800 dark:text-white sm:text-lg">
                  Quick Heads-Up!
                </p>
                <p className="mt-1 text-[13px] leading-snug tracking-[-0.01em] text-slate-600 dark:text-slate-200/82">
                  this portfolio is built with a desktop-style layout in mind,
                  so a few bits may feel a little tighter here.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowMobileNotice(false)}
                className="
                    shrink-0 rounded-full
                    border border-slate-300/60
                    bg-white/70
                    px-4 py-2 text-sm font-semibold
                    text-slate-700
                    transition-all
                    hover:-translate-y-0.5 hover:bg-white/90
                    dark:border-white/24 dark:bg-white/14 dark:text-white
                  "
              >
                alrighty
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onMouseEnter={handleMascotHover}
        aria-label="Chokee mascot"
        className="group fixed bottom-4 left-4 z-40 hidden items-end justify-start focus:outline-none sm:flex"
      >
        <motion.img
          src="/images/chokee3.png"
          alt="Chokee mascot"
          animate={{ y: [0, -8, 0] }}
          transition={{
            duration: 3.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="h-28 w-28 md:h-32 md:w-32 object-contain transition-all duration-300 ease-out group-hover:drop-shadow-[0_18px_14px_rgba(0,0,0,0.32)] group-focus-visible:drop-shadow-[0_18px_14px_rgba(0,0,0,0.32)]"
          draggable={false}
        />
      </button>

      {/* DRAGGABLE POP-UP WINDOWS */}
      <AnimatePresence>
        {/* --- ABOUT WINDOW --- */}
        {isOpen("about") && (
          <DraggableWindow
            key="about-window"
            title="about_me.txt"
            {...windowProps("about")}
            maxWidth={850}
            initialTop="6vh"
            fixedContent={
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-sky-100 dark:bg-slate-700 flex-shrink-0 border-4 border-white dark:border-slate-800 shadow-lg flex items-center justify-center overflow-hidden">
                  <img
                    src="/images/aboutme/Featured.png"
                    alt="Julian's Profile Picture"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-center md:text-left space-y-2 mt-2 md:mt-0">
                  <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                    Julian Gabriel Ramirez
                  </h2>
                  <p className="text-sm md:text-base opacity-90 leading-relaxed">
                    4th-year Computer Science student specializing in Data
                    Science. <br />
                    Based in North Caloocan, Metro Manila.
                  </p>
                </div>
              </div>
            }
          >
            <div className="space-y-6 pr-2 md:pr-4">
              {/* Education */}
              <section className="flex flex-col md:flex-row gap-5 items-stretch">
                <div className="w-full md:w-1/3 flex-shrink-0">
                  <ImageCarousel
                    images={[
                      "/images/aboutme/Online.png",
                      "/images/aboutme/CSS.jpg",
                    ]}
                  />
                </div>
                <div className="w-full md:w-2/3 flex flex-col justify-center">
                  <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <GradCapSticker className="w-8 h-8 shrink-0" />
                    Academic Journey
                  </h3>
                  <div className="opacity-90 leading-relaxed text-sm text-gray-700 dark:text-gray-300 space-y-2 text-justify">
                    <p>
                      I recently graduated from the University of Santo Tomas in
                      Computer Science, specializing in Data Science. Aiming to
                      solve real-world problems, my thesis focused on mitigating{" "}
                      <span className="text-sky-500 dark:text-sky-400 font-medium">
                        spatial bias in flood risk prediction models
                      </span>{" "}
                      for the Philippines, and our team is currently working on
                      getting it published.
                    </p>
                    <p>
                      I genuinely love this field for the challenge of building
                      things from scratch and solving tricky problems to create
                      functional software. Looking ahead, I am considering a
                      Master's degree to dive deeper into the complex algorithms
                      and computing principles behind it all.
                    </p>
                  </div>
                </div>
              </section>

              <hr className="border-gray-200 dark:border-white/10" />

              {/* Tech & Projects */}
              <section className="flex flex-col md:flex-row gap-5 items-stretch">
                <div className="w-full md:w-1/3 flex-shrink-0">
                  <ImageCarousel
                    images={[
                      "/images/aboutme/cics.png",
                      "/images/aboutme/tomweb.jpg",
                    ]}
                  />
                </div>
                <div className="w-full md:w-2/3 flex flex-col justify-center">
                  <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <CodeSticker className="w-8 h-8 shrink-0" />
                    Tech & Projects
                  </h3>
                  <p className="opacity-90 leading-relaxed text-sm mb-3 text-gray-700 dark:text-gray-300">
                    I spend most of my time building full-stack web apps and
                    wrangling data. My go-to tools are{" "}
                    <span className="text-amber-500 font-medium">
                      Next.js, React, and TypeScript.
                    </span>
                  </p>
                  <ul className="list-disc ml-4 space-y-1 opacity-90 text-sm text-gray-700 dark:text-gray-300">
                    <li>
                      Completed a Software Engineering internship at{" "}
                      <strong>Amdocs</strong>.
                    </li>
                    <li>
                      Building <strong>Commit</strong>, a developer-focused
                      habit tracker.
                    </li>
                    <li>
                      Leading frontend development for the{" "}
                      <strong>Angat Bayanihan Volunteer Network (ABVN)</strong>{" "}
                      microsite.
                    </li>
                  </ul>
                </div>
              </section>

              <hr className="border-gray-200 dark:border-white/10" />

              {/* Off Keyboard */}
              <section className="flex flex-col md:flex-row gap-5 items-stretch">
                <div className="w-full md:w-1/3 flex-shrink-0">
                  <ImageCarousel
                    images={[
                      "/images/aboutme/bar.JPG",
                      "/images/aboutme/sun.JPG",
                    ]}
                  />
                </div>
                <div className="w-full md:w-2/3 flex flex-col justify-center">
                  <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <GamepadSticker className="w-8 h-8 shrink-0" />
                    Off the Keyboard
                  </h3>
                  <p className="opacity-90 leading-relaxed text-sm text-gray-700 dark:text-gray-300">
                    Outside of coding, I'm usually catching up on{" "}
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      Frieren
                    </span>{" "}
                    or{" "}
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      Blue Lock
                    </span>
                    , diving into titles like{" "}
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      Until Then
                    </span>
                    ,{" "}
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      FNAF
                    </span>
                    , and{" "}
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      TETR.IO
                    </span>
                    , or watching
                    basketball court and hitting the football field. I also have
                    a passion for constantly maxing out my "life stats" by
                    picking up new skills, whether that's learning Blender,
                    studying music theory, or building out my home lab.
                  </p>
                </div>
              </section>

              <hr className="border-gray-200 dark:border-white/10" />

              {/* Others Section */}
              <section className="pt-2">
                <h3 className="text-lg font-bold mb-3 text-gray-900 dark:text-gray-100">
                  Other quick facts:
                </h3>
                <ul className="list-disc ml-5 space-y-2 opacity-90 text-sm">
                  <li>
                    This portfolio UI design was inspired by Sharlene Yap's
                    website!
                  </li>
                  <li>
                    That's it for now, there are some more projects I'm working
                    on in the background that I'll release soon :)
                  </li>
                  <li>
                    The dog chibi on the bottom left was commissioned from{" "}
                    <a
                      href="https://x.com/082507v"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-500 dark:text-sky-400 font-medium hover:underline"
                    >
                      Losea (@082507v)
                    </a>
                    .
                  </li>
                </ul>
                <p className="mt-4 text-sm opacity-80">
                  See more on{" "}
                  <a
                    href="https://github.com/marstio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-500 font-medium hover:underline"
                  >
                    GitHub
                  </a>
                </p>
              </section>
            </div>
          </DraggableWindow>
        )}

        {/* --- WORK WINDOW --- */}
        {isOpen("work") && (
          <DraggableWindow
            key="work-window"
            title="experience.sh"
            {...windowProps("work")}
          >
            <div className="space-y-8">
              {/* Amdocs */}
              <div>
                <h2 className="text-xl font-bold">Software Engineer Intern</h2>
                <p className="text-rose-500 dark:text-rose-400 font-mono text-sm mt-1">
                  Amdocs | Jan 2026 - Apr 2026
                </p>
                <ul className="list-disc ml-5 mt-3 opacity-90 space-y-2 text-sm leading-relaxed">
                  <li>
                    Engineered a centralized Next.js (TypeScript) dashboard for
                    Korean Telecom to monitor real-time server health metrics
                    (CPU, RAM, Disk) across multiple remote nodes using
                    node-ssh.
                  </li>
                  <li>
                    Fortified application security by implementing HMAC-signed
                    httpOnly session cookies, strict input sanitization, and
                    rate-limiting protocols.
                  </li>
                  <li>
                    Architected end-to-end operational auditability by securely
                    logging all user actions to an Oracle database via SSH and
                    sqlplus, while optimizing UI performance through client-side
                    status caching and controlled concurrency.
                  </li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ImageAttachmentBadge
                    src="/images/experience/KT.png"
                    title="kt_dashboard_v1.png"
                  />
                  <ImageAttachmentBadge
                    src="/images/experience/interns.JPG"
                    title="amdocs_interns.png"
                  />
                </div>
              </div>

              {/* TomasinoWeb */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-5">
                <h2 className="text-xl font-bold">Front-end Developer</h2>
                <p className="text-yellow-500 dark:text-yellow-400 font-mono text-sm mt-1">
                  TomasinoWeb | 2025 - Present
                </p>
                <ul className="list-disc ml-5 mt-3 opacity-90 space-y-2 text-sm leading-relaxed">
                  <li>
                    Contributed to the development of over 4 websites, focusing
                    on coding key components to enhance functionality and user
                    experience.
                  </li>
                  <li>
                    Collaborated seamlessly with a cross-functional team to
                    ensure the successful integration of various website
                    features.
                  </li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ImageAttachmentBadge
                    src="/images/experience/jointomasinoweb.jpg"
                    title="tw_r101.jpg"
                  />
                </div>
              </div>

              {/* Computer Science Society */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-5">
                <h2 className="text-xl font-bold">
                  Executive Associate of the President
                </h2>
                <p className="text-blue-500 dark:text-blue-400 font-mono text-sm mt-1">
                  UST Computer Science Society | 2025 - Present
                </p>
                <ul className="list-disc ml-5 mt-3 opacity-90 space-y-2 text-sm leading-relaxed">
                  <li>
                    Drove the execution of 3+ key organizational initiatives by
                    proactively identifying areas of contribution and ensuring
                    strategic alignment with the President's vision.
                  </li>
                  <li>
                    Facilitated and managed high-level communication between the
                    President's office and cross-functional committees to ensure
                    project coherence.
                  </li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ImageAttachmentBadge
                    src="/images/experience/assem.JPEG"
                    title="css_assembly_2025.png"
                  />
                </div>
              </div>

              {/* Community Development Volunteer */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-5">
                <h2 className="text-xl font-bold">
                  Community Development Volunteer
                </h2>
                <p className="text-green-600 dark:text-green-400 font-mono text-sm mt-1">
                  Sierra Madre | 2024
                </p>
                <ul className="list-disc ml-5 mt-3 opacity-90 space-y-2 text-sm leading-relaxed">
                  <li>
                    Collaborated with a team to develop a community website for
                    Sierra Madre using the React Framework.
                  </li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ImageAttachmentBadge
                    src="/images/experience/savesierramadre.jpg"
                    title="save_sierra_madre.png"
                  />
                </div>
              </div>
            </div>
          </DraggableWindow>
        )}

        {/* --- PROJECTS WINDOW --- */}
        {isOpen("projects") && (
          <DraggableWindow
            key="projects-window"
            title="projects.json"
            {...windowProps("projects")}
          >
            <div className="space-y-6">
              {/* Flood Risk Prediction Thesis */}
              <div>
                <h2 className="text-xl font-bold">
                  Flood Risk Prediction Thesis
                </h2>
                <p className="text-amber-500 font-mono text-xs mt-1">
                  Data Science / Machine Learning
                </p>
                <div className="opacity-90 mt-2 text-sm leading-relaxed space-y-3">
                  <p className="italic">
                    "A Residual-Driven Cascading Hybrid Spatially-Aware Random
                    Forest and XGBoost Approach for Spatial Bias Mitigation in
                    Philippine Urban-Rural Flood Risk Prediction."
                  </p>
                  <p>
                    Awarded <strong>Best Thesis</strong>, this research
                    addresses the critical challenge of flood risk forecasting
                    in the Philippines by accounting for the vast geographical
                    differences between urban centers and rural provinces.
                    Instead of relying on traditional models that struggle with
                    spatial variations, our team engineered a hybrid machine
                    learning solution:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>
                      <strong>Core Architecture:</strong> Cascaded Random Forest
                      and XGBoost algorithms to build a robust predictive
                      baseline.
                    </li>
                    <li>
                      <strong>Bias Mitigation:</strong> Integrated spatial
                      autocorrelation testing to actively target and reduce
                      spatial bias, ensuring the algorithm accurately interprets
                      diverse terrains.
                    </li>
                    <li>
                      <strong>Real-World Impact:</strong> Delivered a reliable,
                      terrain-aware predictive tool designed to enhance local
                      disaster risk reduction and planning efforts.
                    </li>
                  </ul>
                </div>
                {renderCommandToggle("thesis")}
                {renderProjectAssets("thesis", [
                  "/images/projects/best-thesis.JPG",
                  "/images/projects/thesis-dashboard.png",
                  "/images/projects/bastemayor.png",
                  "/images/projects/ustt.jpg",
                ])}
              </div>

              {/* Victimatch */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-4">
                <h2 className="text-xl font-bold">Victimatch</h2>
                <p className="text-amber-500 font-mono text-xs mt-1">
                  Hackathon / Next.js / Firebase
                </p>
                <div className="opacity-90 mt-3 text-sm leading-relaxed space-y-4">
                  <p>
                    Built during a fast-paced hackathon at Ateneo, Victimatch is
                    a disaster response platform designed to bridge the critical
                    gap between those in need and those ready to help.
                  </p>
                  <p>
                    To ensure rapid response times, we engineered an{" "}
                    <strong>AI-powered matching system</strong> that categorizes
                    emergency requests and seamlessly connects victims with
                    verified volunteers. By integrating{" "}
                    <strong>Next.js, Firebase, and WebSockets</strong> with the{" "}
                    <strong>Google Maps API</strong>, the platform provides
                    real-time location tracking and secure registration.
                  </p>
                  <p>
                    Beyond its technical architecture, the project is deeply
                    rooted in the Filipino values of <em>bayanihan</em> and{" "}
                    <em>pakikipagkapwa-tao</em>—leveraging tech to build a
                    highly accessible network driven by compassion, commitment,
                    and competence during national crises.
                  </p>
                </div>
                {renderCommandToggle("victimatch")}
                {renderProjectAssets("victimatch", [
                  "/images/projects/compsat.jpg",
                  "/images/projects/compsat2.jpg",
                  "/images/projects/compsat3.jpg",
                  "/images/projects/victimatch2.png",
                ])}
              </div>

              {/* DLSU Data Science Workshop */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-4">
                <h2 className="text-xl font-bold">
                  Data Science Workshop @ DLSU
                </h2>
                <p className="text-amber-500 font-mono text-xs mt-1">
                  Masterclass / Python / SQL / Tableau / Excel
                </p>
                <div className="opacity-90 mt-3 text-sm leading-relaxed space-y-4 text-justify">
                  <p>
                    I attended an intensive, four-session data science workshop
                    hosted at De La Salle University. The program was led by Dr.
                    Jennifer Widom, the Dean of Engineering at Stanford
                    University, as part of her international instructional
                    series.
                  </p>
                  <p>
                    The curriculum was entirely hands-on, focusing on practical
                    data manipulation and analysis. Across the sessions, we
                    worked directly with core data tools, covering advanced
                    spreadsheet analysis in Excel, database querying with SQL,
                    statistical data testing in Python, and building interactive
                    visualization dashboards using Tableau.
                  </p>
                  <p>
                    I am incredibly thankful for this experience. Having the
                    opportunity to learn these core data principles directly
                    under a Stanford professor alongside fellow student
                    developers was both highly challenging and deeply rewarding.
                  </p>
                </div>
                {renderCommandToggle("dlsu-workshop")}
                {renderProjectAssets("dlsu-workshop", [
                  "/images/projects/dlsu.jpg",
                  "/images/projects/dlsu2.jpg",
                  "/images/projects/dlsu3.jpg",
                  "/images/projects/dlsu4.jpg",
                ])}
              </div>

              {/* School Organization Works */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-4">
                <h2 className="text-xl font-bold">School Organization Works</h2>
                <p className="text-amber-500 font-mono text-xs mt-1">
                  Front End / Typescript / NextJS / Firebase / React
                </p>
                <p className="opacity-90 mt-2 text-sm leading-relaxed">
                  CSS and TomasinoWeb projects for the University of Santo Tomas
                  Computer Science
                </p>
                {renderCommandToggle("org_works")}
                {renderProjectAssets("org_works", [
                  "/images/projects/uaap-tomasinoweb.jpg",
                  "/images/projects/savesierramadre.jpg",
                  "/images/projects/jointomasinoweb.jpg",
                  "/images/projects/AngatBuhay.png",
                ])}
              </div>

              {/* FoodLoop PH */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-4">
                <h2 className="text-xl font-bold">FoodLoop PH</h2>
                <p className="text-amber-500 font-mono text-xs mt-1">
                  Startup MVP
                </p>
                <p className="opacity-90 mt-2 text-sm leading-relaxed">
                  A marketplace platform designed to rescue surplus food from
                  restaurants, applying lean canvas business models.
                </p>
                {renderCommandToggle("foodloop")}
                {renderProjectAssets("foodloop", [
                  "/images/projects/FoodLoop-MVP.png",
                ])}
              </div>

              {/* Java 2D Animations */}
              <div className="border-t border-gray-300 dark:border-white/10 pt-4">
                <h2 className="text-xl font-bold">Java 2D Animations</h2>
                <p className="text-amber-500 font-mono text-xs mt-1">
                  Creative Coding
                </p>
                <p className="opacity-90 mt-2 text-sm leading-relaxed">
                  Developed extensive problem-solving scripts using Java 2D
                  graphics, focusing on shape transformations and custom
                  animations.
                </p>
                {renderCommandToggle("java2d")}
                {renderProjectAssets("java2d", [
                  "/images/projects/java2d1.JPEG",
                  "/images/projects/java2d2.png",
                ])}
              </div>
            </div>
          </DraggableWindow>
        )}

        {/* --- CONTACT WINDOW --- */}
        {isOpen("contact") && (
          <DraggableWindow
            key="contact-window"
            title="contact.exe"
            {...windowProps("contact")}
          >
            <div className="flex flex-col items-center justify-center text-center space-y-6 py-8 px-4 max-w-[560px] mx-auto">
              <h2 className="text-4xl font-semibold tracking-tight">
                Get in touch
              </h2>

              <p className="max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-300">
                For opportunities, collaborations, or questions about my work,
                email is the best way to reach me.
              </p>

              <img
                src="/images/aboutme/Featured.png"
                alt="Chokee holding an envelope"
                className="w-44 h-44 object-contain rounded-md shadow-md"
              />

              <div className="text-sm opacity-90">
                <div className="mb-3">
                  <span className="text-sm text-slate-500 mr-2">
                    email me at:
                  </span>
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-sky-500 font-medium underline-offset-2 hover:underline"
                  >
                    {contactEmail}
                  </a>
                </div>

                <div className="flex items-center justify-center gap-3">
                  <a
                    href={`mailto:${contactEmail}?subject=Portfolio%20Contact&body=Hi%20Julian%2C%0A%0A`}
                    className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-md text-base font-medium transition-colors"
                  >
                    Send me an email
                  </a>

                  <button
                    type="button"
                    onClick={copyContactEmail}
                    className="px-5 py-3 text-base text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-white/5 rounded-md border border-slate-300 dark:border-white/15 hover:bg-white dark:hover:bg-white/10 transition-colors"
                  >
                    {emailCopied ? "Copied" : "Copy email"}
                  </button>
                </div>
              </div>
            </div>
          </DraggableWindow>
        )}

        {/* --- IMAGE PREVIEW WINDOWS (several can be open on desktop) --- */}
        {Object.entries(previews)
          .filter(([id]) => isOpen(id))
          .map(([id, preview]) => (
            <DraggableWindow
              key={id}
              title={`Preview - ${preview.title}`}
              {...windowProps(id)}
              maxWidth={720}
              initialTop="8vh"
            >
              <div className="flex justify-center items-center h-full p-2 bg-gray-100 dark:bg-black/30 rounded-lg overflow-hidden min-h-[200px]">
                <img
                  src={preview.src}
                  alt={preview.title}
                  className="max-w-full max-h-[50vh] md:max-h-[55vh] object-contain rounded shadow-sm border border-gray-300 dark:border-white/10"
                />
              </div>
            </DraggableWindow>
          ))}
      </AnimatePresence>
    </main>
  );
}
