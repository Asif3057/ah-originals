import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";
import Logo from "@/components/Logo";

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="flex flex-1 items-center justify-center px-5 py-20">
      <div className="w-full max-w-sm">
        <Logo className="h-12" priority />
        <h1 className="mt-4 text-sm text-black/60">Admin sign in</h1>
        <LoginForm />
      </div>
    </div>
  );
}
