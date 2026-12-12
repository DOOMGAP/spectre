import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "SPECTRE · Personal Trading Assessment & Roadmap",
  description:
    "An adaptive, honest trading assessment delivering a personalized educational roadmap and long-term support.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07090d] text-[#f4f6f9] antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 left-1/2 h-[520px] w-[780px] -translate-x-1/2 rounded-full bg-emerald-500/[0.06] blur-[140px]" />
          <div className="absolute bottom-0 right-0 h-[380px] w-[480px] rounded-full bg-amber-500/[0.04] blur-[140px]" />
        </div>

        <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#07090d]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs font-bold tracking-widest text-emerald-400 transition group-hover:border-emerald-400">
                S
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold tracking-[0.22em] text-white">
                  SPECTRE
                </span>
                <span className="text-[10px] tracking-wider text-slate-400">
                  DISCOVER · DELIVER · FOLLOW UP
                </span>
              </div>
            </Link>

            <nav className="flex items-center gap-2 sm:gap-3 text-xs font-medium">
              <Link
                href="/"
                className="rounded-lg px-3 py-1.5 text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
              >
                Assessment
              </Link>
              <Link
                href="/admin"
                className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-emerald-300 transition hover:border-emerald-500/40 hover:bg-emerald-500/10"
              >
                Pipeline &amp; Stage 3 Console
              </Link>
            </nav>
          </div>
        </header>

        <main>{children}</main>
      </body>
    </html>
  );
}
