import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-6">
        <div className="font-display text-xl text-brand-text tracking-wide">
          LaserYard <span className="text-brand-accent">Audio</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-sm font-body text-brand-textMuted hover:text-brand-text transition-colors duration-200"
          >
            Dashboard
          </Link>
          <Link
            href="/generate"
            className="text-sm font-body text-brand-textMuted hover:text-brand-text transition-colors duration-200"
          >
            Generate Music
          </Link>
          <Link
            href="/upload"
            className="px-5 py-2.5 bg-brand-accent hover:bg-brand-accentHover text-brand-bg text-sm font-body font-medium rounded-full transition-colors duration-200"
          >
            Upload Audio
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-20 md:py-32">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          {/* Decorative line */}
          <div
            className="w-12 h-px bg-brand-accent mx-auto"
            aria-hidden="true"
          />

          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-semibold text-brand-text leading-tight text-balance">
            Sound, Etched
            <br />
            <span className="text-brand-accent italic">in Crystal</span>
          </h1>

          <p className="font-body text-lg md:text-xl text-brand-textMuted max-w-xl mx-auto leading-relaxed text-pretty">
            Upload an audio message, receive a QR code. Laser-engrave it onto
            crystal, and give someone a moment they can hear forever.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/upload"
              className="group px-8 py-4 bg-brand-accent hover:bg-brand-accentHover text-brand-bg font-body font-medium rounded-full transition-all duration-300 hover:shadow-[0_0_30px_rgba(212,165,116,0.3)] flex items-center gap-2"
            >
              Create a Memory
              <svg
                className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                />
              </svg>
            </Link>
            <Link
              href="/generate"
              className="group px-8 py-4 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/10 font-body font-medium rounded-full transition-all duration-300 flex items-center gap-2"
            >
              Generate Music
              <svg
                className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                />
              </svg>
            </Link>
          </div>
        </div>

        {/* How it works */}
        <div className="mt-32 max-w-4xl mx-auto w-full">
          <h2 className="font-display text-sm tracking-[0.25em] uppercase text-brand-accentMuted text-center mb-12">
            How It Works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {[
              {
                step: "01",
                title: "Upload",
                desc: "Upload an audio file or record directly in your browser.",
                icon: (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                  />
                ),
              },
              {
                step: "02",
                title: "Engrave",
                desc: "Get a unique QR code for laser engraving onto crystal products.",
                icon: (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zm0 9.75c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zm9.75-9.75c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5z"
                  />
                ),
              },
              {
                step: "03",
                title: "Listen",
                desc: "Recipients scan the QR code and instantly hear the audio.",
                icon: (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
                  />
                ),
              },
            ].map(({ step, title, desc, icon }) => (
              <div key={step} className="text-center group">
                <div className="w-14 h-14 rounded-2xl border border-brand-border bg-brand-surface mx-auto mb-5 flex items-center justify-center transition-colors duration-300 group-hover:border-brand-accent/40">
                  <svg
                    className="w-6 h-6 text-brand-accent"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    {icon}
                  </svg>
                </div>
                <div className="text-xs font-body text-brand-accentMuted tracking-wider mb-2">
                  {step}
                </div>
                <h3 className="font-display text-lg font-semibold text-brand-text mb-2">
                  {title}
                </h3>
                <p className="font-body text-sm text-brand-textMuted leading-relaxed">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 md:px-12 py-8 border-t border-brand-border/50">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 max-w-6xl mx-auto">
          <div className="font-display text-sm text-brand-textMuted">
            LaserYard Audio
          </div>
          <p className="text-xs text-brand-textMuted/60 font-body">
            Audio memories, preserved forever.
          </p>
        </div>
      </footer>
    </main>
  );
}
