import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/auth";
import { logout } from "@/lib/admin/actions/auth";
import { supabaseConfigured } from "@/lib/supabase/server";
import AdminNav from "@/components/admin/AdminNav";
import Logo from "@/components/Logo";

// Every page under /admin (except /admin/login) is behind this check.
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");

  return (
    <>
      <header className="border-b border-black/10 bg-sand/40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-5 pt-3 md:px-8">
          <Link href="/admin" className="flex items-center gap-3 py-2">
            <Logo className="h-8" />
            <span className="font-heading text-sm font-medium tracking-[0.3em] text-black/50 uppercase">Admin</span>
          </Link>
          <div className="flex items-center gap-4 py-2 text-xs">
            <Link href="/" target="_blank" className="text-black/60 hover:text-ink">
              View shop ↗
            </Link>
            <form action={logout}>
              <button className="text-black/60 underline underline-offset-2 hover:text-ink">Sign out</button>
            </form>
          </div>
          <div className="w-full">
            <AdminNav />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 md:px-8 md:py-10">
        {supabaseConfigured() ? (
          children
        ) : (
          <div className="max-w-xl border border-black/10 p-6">
            <h1 className="font-heading text-base font-semibold tracking-[0.15em] uppercase">Connect Supabase</h1>
            <p className="mt-3 text-sm text-black/70">
              The admin panel needs your Supabase database. Add <code>SUPABASE_URL</code> and{" "}
              <code>SUPABASE_SECRET_KEY</code> to <code>.env.local</code>, then restart the site. Step-by-step
              instructions are in <code>docs/SUPABASE_SETUP.md</code>.
            </p>
            <p className="mt-3 text-sm text-black/70">
              Until then, the shop shows the sample products from <code>data/products.ts</code> and orders can&apos;t be
              placed.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
