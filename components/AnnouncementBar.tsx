"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";

const INTERVAL_MS = 4000;

export default function AnnouncementBar() {
  const messages = site.announcements;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || messages.length < 2) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % messages.length),
      INTERVAL_MS,
    );
    return () => clearInterval(id);
  }, [paused, messages.length]);

  if (messages.length === 0) return null;

  return (
    <div
      className="bg-ink text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-live="polite"
    >
      <div className="relative mx-auto h-9 max-w-7xl overflow-hidden px-5">
        {messages.map((m, i) => (
          <p
            key={m}
            aria-hidden={i !== index}
            className={`absolute inset-0 flex items-center justify-center px-5 text-center font-heading text-[10px] font-medium tracking-[0.2em] uppercase transition-all duration-500 motion-reduce:transition-none sm:text-[11px] ${
              i === index
                ? "translate-y-0 opacity-100"
                : "translate-y-2 opacity-0"
            }`}
          >
            {m}
          </p>
        ))}
      </div>
    </div>
  );
}
