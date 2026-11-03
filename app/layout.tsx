import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { logout } from "./actions";
import { getSession } from "@/lib/auth";
import { dataSource } from "@/lib/repo";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead Inbox Admin",
  description: "Admin dashboard for an AI-scored lead inbox",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const source = dataSource();
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/leads" className="brand">
            Lead Inbox <span>Admin</span>
          </Link>
          <span className={`source source-${source}`} title="Where the leads on this screen come from">
            {source === "demo" ? "Demo data" : "Supabase"}
          </span>
          {session && (
            <form action={logout} className="topbar-right">
              <span className="who">{session.sub}</span>
              <button type="submit" className="btn btn-ghost btn-sm">
                Log out
              </button>
            </form>
          )}
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
