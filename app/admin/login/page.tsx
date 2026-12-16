import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="flex flex-1 items-center justify-center px-5 py-20">
      <div className="w-full max-w-sm">
        <p className="font-heading text-lg font-bold tracking-[0.3em] uppercase">AH Originals</p>
        <h1 className="mt-2 text-sm text-black/60">Admin sign in</h1>
        <LoginForm />
      </div>
    </div>
  );
}
