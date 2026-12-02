export default function HomePage() {
  return (
    <main className="min-h-screen bg-pearl text-graphite flex items-center justify-center px-6 py-24">
      <section className="glass-surface prismatic-border-hover max-w-2xl w-full rounded-2xl p-8 md:p-12 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-solar" />
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate-text">
            Suryajyoti Digital // Architecture Scaffold
          </span>
        </div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold tracking-tight text-graphite mb-4">
          Pearl × Graphite × Prismatic
        </h1>
        <p className="text-base md:text-lg leading-relaxed text-slate-text">
          Next.js App Router foundation initialized with strict TypeScript, Tailwind CSS design tokens, and typography pipeline.
        </p>
      </section>
    </main>
  );
}
