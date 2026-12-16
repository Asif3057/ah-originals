"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ProductImageData } from "@/lib/types";
import { CloseIcon } from "../icons";

// Product photos.
// Mobile: swipe between photos, tap to open full screen.
// Desktop: thumbnails + main photo that magnifies under the mouse; click for full screen.
// Full screen: swipe/arrows between photos, tap or click to zoom, drag to pan.
export default function Gallery({ images }: { images: ProductImageData[] }) {
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const n = images.length;

  const onScroll = () => {
    const el = scroller.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const goTo = (i: number) => {
    setIndex(i);
    scroller.current?.scrollTo({ left: i * scroller.current.clientWidth, behavior: "smooth" });
  };

  if (n === 0) return <div className="aspect-[3/4] bg-sand" />;

  return (
    <div>
      {/* Mobile carousel */}
      <div className="relative md:hidden">
        <div
          ref={scroller}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <button
              key={img.src}
              onClick={() => setViewer(i)}
              aria-label={`Open photo ${i + 1} of ${n} full screen`}
              className="relative aspect-[3/4] w-full shrink-0 snap-center bg-sand"
            >
              <Photo image={img} priority={i === 0} sizes="100vw" />
            </button>
          ))}
        </div>
        {n > 1 && (
          <div className="flex justify-center gap-2 pt-3">
            {images.map((img, i) => (
              <button
                key={img.src}
                onClick={() => goTo(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className="flex h-5 items-center"
              >
                <span className={`block h-0.5 transition-all ${i === index ? "w-8 bg-ink" : "w-4 bg-black/25"}`} />
              </button>
            ))}
          </div>
        )}
        <ZoomHint className={`absolute right-3 ${n > 1 ? "bottom-11" : "bottom-3"}`} />
      </div>

      {/* Desktop: thumbnails + hover zoom */}
      <div className="hidden gap-4 md:flex">
        {n > 1 && (
          <div className="flex w-20 shrink-0 flex-col gap-3">
            {images.map((img, i) => (
              <button
                key={img.src}
                onClick={() => setIndex(i)}
                onMouseEnter={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={`relative aspect-[3/4] overflow-hidden bg-sand outline-offset-2 ${
                  i === index ? "outline outline-1 outline-ink" : "opacity-70 hover:opacity-100"
                }`}
              >
                <Photo image={img} sizes="80px" />
              </button>
            ))}
          </div>
        )}
        <HoverZoom image={images[index] ?? images[0]} onOpen={() => setViewer(index)} />
      </div>

      {viewer !== null && <Viewer images={images} start={viewer} onClose={() => setViewer(null)} />}
    </div>
  );
}

function Photo({
  image,
  priority,
  sizes,
  className = "object-cover",
  style,
}: {
  image: ProductImageData;
  priority?: boolean;
  sizes: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      fill
      priority={priority}
      sizes={sizes}
      unoptimized={image.src.endsWith(".svg")}
      className={className}
      style={style}
      draggable={false}
    />
  );
}

function ZoomHint({ className = "" }: { className?: string }) {
  return (
    <span className={`pointer-events-none flex h-8 w-8 items-center justify-center rounded-full bg-white/85 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5" />
      </svg>
    </span>
  );
}

function HoverZoom({ image, onOpen }: { image: ProductImageData; onOpen: () => void }) {
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  return (
    <button
      onClick={onOpen}
      aria-label="Open photo full screen"
      onMouseEnter={() => setZoom(true)}
      onMouseLeave={() => setZoom(false)}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
      }}
      className="relative aspect-[3/4] flex-1 cursor-zoom-in overflow-hidden bg-sand"
    >
      <Photo
        image={image}
        priority
        sizes="(min-width: 1024px) 50vw, 60vw"
        className="object-cover transition-transform duration-200"
        style={{ transform: zoom ? "scale(2)" : "none", transformOrigin: origin }}
      />
      <ZoomHint className="absolute right-4 bottom-4" />
    </button>
  );
}

const ZOOM = 2.5;

function Viewer({
  images,
  start,
  onClose,
}: {
  images: ProductImageData[];
  start: number;
  onClose: () => void;
}) {
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const n = images.length;

  const go = (d: number) => {
    setZoom(false);
    setI((cur) => (cur + d + n) % n);
  };

  useEffect(() => {
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pointFrom = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const clamp = (v: number) => Math.max(0, Math.min(100, v));

  return (
    <div role="dialog" aria-modal="true" aria-label="Product photos" className="fixed inset-0 z-[70] flex flex-col bg-white">
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <span className="text-xs text-black/60">
          {i + 1} / {n}
        </span>
        <span className="hidden text-xs text-black/50 sm:block">
          {zoom ? "Drag to look around · click to zoom out" : "Click or tap to zoom"}
        </span>
        <button ref={closeRef} onClick={onClose} aria-label="Close" className="-mr-2 p-2">
          <CloseIcon />
        </button>
      </div>

      <div
        className={`relative flex-1 touch-none overflow-hidden select-none ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, ox: origin.x, oy: origin.y, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) {
            if (zoom && e.pointerType === "mouse") setOrigin(pointFrom(e)); // follow mouse
            return;
          }
          const dx = e.clientX - d.x;
          const dy = e.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 6) {
            d.moved = true;
            setDragging(true);
          }
          if (zoom && d.moved) {
            const r = e.currentTarget.getBoundingClientRect();
            setOrigin({ x: clamp(d.ox - (dx / r.width) * 150), y: clamp(d.oy - (dy / r.height) * 150) });
          }
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          setDragging(false);
          if (!d) return;
          const dx = e.clientX - d.x;
          if (!d.moved) {
            if (!zoom) setOrigin(pointFrom(e));
            setZoom(!zoom);
          } else if (!zoom && Math.abs(dx) > 50 && n > 1) {
            go(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
      >
        <Photo
          image={images[i]}
          sizes="100vw"
          className={`object-contain ${dragging ? "" : "transition-transform duration-300"}`}
          style={{ transform: zoom ? `scale(${ZOOM})` : "none", transformOrigin: `${origin.x}% ${origin.y}%` }}
        />
        {n > 1 && !zoom && (
          <>
            <ViewerArrow dir="prev" onClick={() => go(-1)} />
            <ViewerArrow dir="next" onClick={() => go(1)} />
          </>
        )}
      </div>

      {n > 1 && (
        <div className="flex shrink-0 justify-center gap-2 py-4">
          {images.map((img, k) => (
            <button
              key={img.src}
              onClick={() => {
                setZoom(false);
                setI(k);
              }}
              aria-label={`Show photo ${k + 1}`}
              aria-current={k === i}
              className={`relative h-16 w-12 overflow-hidden bg-sand ${k === i ? "outline outline-1 outline-ink" : "opacity-60"}`}
            >
              <Photo image={img} sizes="48px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ViewerArrow({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow sm:flex ${
        dir === "prev" ? "left-4" : "right-4"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d={dir === "prev" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
      </svg>
    </button>
  );
}
