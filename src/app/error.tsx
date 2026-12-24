"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalRouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-pearl text-graphite flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md rounded-2xl border border-graphite/10 bg-white/80 p-8 shadow-sm backdrop-blur-md">
        <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-solar/15 text-solar">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-graphite">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-text">
          This page hit an unexpected error. Try reloading it, or head back to the studio homepage.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-graphite px-5 py-2.5 text-sm font-medium text-pearl transition active:scale-[0.98] hover:bg-graphite/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solar"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-graphite/15 bg-white px-5 py-2.5 text-sm font-medium text-graphite transition active:scale-[0.98] hover:bg-graphite/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solar"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
