"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HeroSlide } from "@/data/home";

const INTERVAL_MS = 6000;

export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  const go = useCallback((i: number) => setIndex((i + count) % count), [count]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || count < 2) return;
    const id = setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => clearTimeout(id);
  }, [index, paused, reducedMotion, count, go]);

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative overflow-hidden bg-sand"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
    >
      <div
        className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((s, i) => (
          <div
            key={s.title}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== index}
            inert={i !== index}
            className="relative w-full shrink-0"
          >
            {/* Mobile: image above text. Desktop: text over the left of the image. */}
            <div className="relative aspect-[4/3] md:aspect-[16/7]">
              <Image
                src={s.image.src}
                alt={s.image.alt}
                fill
                priority={i === 0}
                sizes="100vw"
                unoptimized={s.image.src.endsWith(".svg")}
                className="object-cover object-right md:object-center"
              />
            </div>
            <div className="px-5 pt-8 pb-16 md:absolute md:inset-y-0 md:left-0 md:flex md:w-1/2 md:flex-col md:justify-center md:px-12 md:py-0 lg:px-20">
              <p className="font-heading text-xs font-medium tracking-[0.3em] text-brown uppercase">
                {s.eyebrow}
              </p>
              <h2 className="mt-3 text-3xl leading-tight font-semibold md:text-5xl lg:text-6xl">
                {s.title}
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-black/70 md:text-base">
                {s.text}
              </p>
              <Link
                href={s.cta.href}
                className="mt-8 inline-block self-start bg-ink px-10 py-4 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase transition-colors hover:bg-brown"
              >
                {s.cta.label}
              </Link>
            </div>
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <div className="absolute bottom-6 left-5 flex gap-2 md:left-12 lg:left-20">
            {slides.map((s, i) => (
              <button
                key={s.title}
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index}
                className="flex h-6 items-center"
              >
                <span
                  className={`block h-0.5 transition-all duration-300 ${
                    i === index ? "w-10 bg-ink" : "w-5 bg-black/25"
                  }`}
                />
              </button>
            ))}
          </div>
          <div className="absolute right-8 bottom-6 hidden gap-2 md:flex">
            <ArrowButton dir="prev" onClick={() => go(index - 1)} />
            <ArrowButton dir="next" onClick={() => go(index + 1)} />
          </div>
        </>
      )}
    </section>
  );
}

function ArrowButton({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous slide" : "Next slide"}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 transition-colors hover:bg-white"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d={dir === "prev" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
      </svg>
    </button>
  );
}
