import type { Metadata } from "next";
import Link from "next/link";
import { Home, Compass } from "lucide-react";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <main className="min-h-screen bg-pearl text-graphite flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md rounded-2xl border border-graphite/10 bg-white/80 p-8 shadow-sm backdrop-blur-md">
        <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-graphite/10 text-graphite">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs uppercase tracking-widest text-solar">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-graphite">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-text">
          That link moved or does not exist. Return to Suryajyoti Digitals to explore services and estimates.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-graphite px-5 py-2.5 text-sm font-medium text-pearl transition active:scale-[0.98] hover:bg-graphite/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solar"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to homepage
          </Link>
        </div>
      </div>
    </main>
  );
}
