"use client";

import { useActionState } from "react";
import { login } from "@/lib/admin/actions/auth";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="mt-8 space-y-4">
      <label className="block">
        <span className="text-xs font-medium">Password</span>
        <input
          type="password"
          name="password"
          required
          autoFocus
          autoComplete="current-password"
          className="mt-1 w-full border border-black/20 px-3 py-3 text-sm outline-none focus:border-ink"
        />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-black">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="w-full bg-ink py-3 font-heading text-xs font-semibold tracking-[0.25em] text-white uppercase hover:bg-brown disabled:bg-black/40"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
