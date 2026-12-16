import type { Metadata } from "next";

// Admin pages are never indexed by search engines.
export const metadata: Metadata = {
  title: { absolute: "Admin | AH Originals" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen flex-col bg-white">{children}</div>;
}
