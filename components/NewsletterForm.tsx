"use client";

import { useState } from "react";

// NOTE: not connected to an email service yet. Submissions are not stored.
// Hook it up to your provider (e.g. Mailchimp, Klaviyo) in handleSubmit.
export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDone(true);
  }

  if (done) {
    return (
      <p className="text-sm text-black/70">
        Thank you. You&apos;ll hear from us soon.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex border-b border-ink">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-black/40"
      />
      <button
        type="submit"
        className="font-heading text-xs font-semibold tracking-[0.2em] uppercase hover:text-brown"
      >
        Join
      </button>
    </form>
  );
}
