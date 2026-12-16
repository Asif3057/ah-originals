"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteProductImage, moveProductImage, uploadProductImage } from "@/lib/admin/actions/products";
import { PHOTO_MAX_BYTES } from "@/lib/admin/product-input";
import { card } from "./ui";

export interface AdminImage {
  id: string;
  url: string;
  colour: string;
}

// Photos per colour. The first photo is the main one in the shop and the
// second shows when a shopper hovers over the product card.
export default function PhotoManager({
  productId,
  colours,
  images,
}: {
  productId: string;
  colours: { name: string; hex: string }[];
  images: AdminImage[];
}) {
  return (
    <section className={card}>
      <h2 className="text-sm font-semibold">Photos</h2>
      <p className="mt-1 text-xs text-black/50">
        JPG, PNG or WebP up to 8 MB each. Portrait photos at a 3:4 ratio look best (for example 1200 × 1600 pixels).
        First photo = main photo, second = shown on hover.
      </p>
      <div className="mt-5 space-y-6">
        {colours.map((c) => (
          <ColourPhotos key={c.name} productId={productId} colour={c} images={images.filter((i) => i.colour === c.name)} />
        ))}
      </div>
      <p className="mt-5 text-xs text-black/50">Added a colour? Save the product first, then add its photos here.</p>
    </section>
  );
}

function ColourPhotos({
  productId,
  colour,
  images,
}: {
  productId: string;
  colour: { name: string; hex: string };
  images: AdminImage[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files];
    const problems: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      if (file.size > PHOTO_MAX_BYTES) {
        problems.push(`${file.name} is over 8 MB`);
        continue;
      }
      setBusy(`Uploading ${i + 1} of ${list.length}…`);
      const form = new FormData();
      form.set("file", file);
      const res = await uploadProductImage(productId, colour.name, form);
      if (!res.ok) problems.push(res.error);
    }
    setBusy(null);
    if (problems.length) setError(problems.join(". "));
    if (fileRef.current) fileRef.current.value = "";
    startTransition(() => router.refresh());
  }

  function run(label: string, action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    setBusy(label);
    startTransition(async () => {
      const res = await action();
      setBusy(null);
      if (!res.ok) setError(res.error ?? "Something went wrong");
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="h-4 w-4 rounded-full border border-black/20" style={{ backgroundColor: colour.hex }} />
        <p className="text-sm font-medium">{colour.name}</p>
        <span className="text-xs text-black/50">
          {images.length} {images.length === 1 ? "photo" : "photos"}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        {images.map((img, i) => (
          <figure key={img.id} className="w-28">
            <div className="relative aspect-[3/4] overflow-hidden bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="h-full w-full object-cover" />
              {i < 2 && (
                <span className="absolute top-1 left-1 bg-white/90 px-1.5 py-0.5 text-[10px] font-medium">
                  {i === 0 ? "Main" : "Hover"}
                </span>
              )}
            </div>
            <figcaption className="mt-1 flex justify-between text-xs">
              <span className="flex gap-1">
                <button
                  type="button"
                  disabled={i === 0 || !!busy}
                  onClick={() => run("Moving…", () => moveProductImage(img.id, -1))}
                  className="px-1 text-black/60 hover:text-ink disabled:opacity-30"
                  aria-label="Move earlier"
                >
                  ←
                </button>
                <button
                  type="button"
                  disabled={i === images.length - 1 || !!busy}
                  onClick={() => run("Moving…", () => moveProductImage(img.id, 1))}
                  className="px-1 text-black/60 hover:text-ink disabled:opacity-30"
                  aria-label="Move later"
                >
                  →
                </button>
              </span>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => window.confirm("Delete this photo?") && run("Deleting…", () => deleteProductImage(img.id))}
                className="text-black/60 underline underline-offset-2 hover:text-ink disabled:opacity-30"
              >
                Delete
              </button>
            </figcaption>
          </figure>
        ))}
        <label
          className={`flex aspect-[3/4] w-28 cursor-pointer flex-col items-center justify-center border border-dashed border-black/30 text-center text-xs text-black/60 hover:border-ink hover:text-ink ${
            busy ? "pointer-events-none opacity-50" : ""
          }`}
        >
          <span className="text-2xl leading-none">+</span>
          <span className="mt-1">Add photos</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={(e) => upload(e.target.files)}
          />
        </label>
      </div>
      {busy && <p className="mt-2 text-xs text-black/60" role="status">{busy}</p>}
      {error && <p className="mt-2 text-xs font-medium" role="alert">⚠ {error}</p>}
    </div>
  );
}
