"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import UploadSuccess from "@/components/UploadSuccess";

type GenerateState = "idle" | "generating" | "success" | "error";

interface GenerateResult {
  id: string;
  playbackUrl: string;
  qrCodeUrl: string;
  waveformUrl?: string | null;
}

const DURATION_OPTIONS = [
  { label: "15s", value: 15000 },
  { label: "30s", value: 30000 },
  { label: "1 min", value: 60000 },
];

const STATUS_MESSAGES = [
  "Composing your music\u2026",
  "Arranging instruments\u2026",
  "Mixing the track\u2026",
  "Adding final touches\u2026",
  "Almost there\u2026",
];

export default function GeneratePage() {
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [duration, setDuration] = useState(30000);
  const [instrumental, setInstrumental] = useState(false);
  const [state, setState] = useState<GenerateState>("idle");
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [error, setError] = useState("");
  const [statusIdx, setStatusIdx] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Rotate status messages during generation
  useEffect(() => {
    if (state === "generating") {
      setStatusIdx(0);
      intervalRef.current = setInterval(() => {
        setStatusIdx((i) => (i + 1) % STATUS_MESSAGES.length);
      }, 6000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [state]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setState("generating");
    setError("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          title: title.trim() || undefined,
          message: message.trim() || undefined,
          duration,
          instrumental,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Generation failed");
      }

      const data = await res.json();
      setResult(data);
      setState("success");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Generation failed. Please try again."
      );
      setState("error");
    }
  };

  const resetForm = () => {
    setState("idle");
    setResult(null);
    setPrompt("");
    setTitle("");
    setMessage("");
    setDuration(30000);
    setInstrumental(false);
    setError("");
  };

  if (state === "success" && result) {
    return (
      <main className="min-h-screen flex flex-col">
        <nav className="flex items-center justify-between px-6 md:px-12 py-6">
          <Link
            href="/"
            className="font-display text-xl text-brand-text tracking-wide"
          >
            LaserYard <span className="text-brand-accent">Audio</span>
          </Link>
        </nav>
        <div className="flex-1 flex items-start justify-center px-6 py-12">
          <div className="w-full max-w-lg">
            <UploadSuccess
              clipId={result.id}
              playbackUrl={result.playbackUrl}
              qrCodeUrl={result.qrCodeUrl}
              waveformUrl={result.waveformUrl}
            />
            <div className="text-center mt-8">
              <button
                onClick={resetForm}
                className="text-sm text-brand-textMuted hover:text-brand-text font-body transition-colors duration-200"
              >
                Generate Another
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-6">
        <Link
          href="/"
          className="font-display text-xl text-brand-text tracking-wide"
        >
          LaserYard <span className="text-brand-accent">Audio</span>
        </Link>
        <Link
          href="/upload"
          className="text-sm font-body text-brand-textMuted hover:text-brand-text transition-colors duration-200"
        >
          Upload Instead
        </Link>
      </nav>

      <div className="flex-1 flex items-start justify-center px-6 py-12">
        <div className="w-full max-w-lg">
          <div className="text-center mb-10">
            <h1 className="font-display text-3xl font-semibold text-brand-text mb-2 text-balance">
              Generate Music with AI
            </h1>
            <p className="font-body text-brand-textMuted">
              Describe the music you want and we&apos;ll create it.
            </p>
          </div>

          {/* Loading state */}
          {state === "generating" && (
            <div className="flex flex-col items-center gap-6 py-16">
              {/* Animated waveform bars */}
              <div className="flex items-center gap-1 h-12">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-2 bg-brand-accent rounded-full animate-pulse"
                    style={{
                      height: `${20 + Math.random() * 28}px`,
                      animationDelay: `${i * 0.15}s`,
                      animationDuration: "0.8s",
                    }}
                  />
                ))}
              </div>
              <p
                className="font-body text-brand-textMuted text-sm animate-pulse"
                aria-live="polite"
              >
                {STATUS_MESSAGES[statusIdx]}
              </p>
              <p className="font-body text-brand-textMuted/50 text-xs">
                This usually takes 30&ndash;60 seconds
              </p>
            </div>
          )}

          {/* Form */}
          {(state === "idle" || state === "error") && (
            <div className="space-y-6">
              {/* Prompt */}
              <div>
                <label
                  htmlFor="gen-prompt"
                  className="block text-sm font-body text-brand-textMuted mb-1.5"
                >
                  Describe your music <span className="text-brand-accent">*</span>
                </label>
                <textarea
                  id="gen-prompt"
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  maxLength={500}
                  placeholder="An upbeat jazz piano piece with a warm, nostalgic feel&#x2026;"
                  autoComplete="off"
                  className="w-full px-4 py-3 bg-brand-surface border border-brand-border rounded-xl text-brand-text font-body text-sm placeholder:text-brand-textMuted/40 resize-none transition-border-color duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-0 focus-visible:border-brand-accent"
                />
                <p className="mt-1 text-xs text-brand-textMuted/50 font-body text-right tabular-nums">
                  {prompt.length}/500
                </p>
              </div>

              {/* Duration pills */}
              <div>
                <span className="block text-sm font-body text-brand-textMuted mb-2">
                  Duration
                </span>
                <div className="flex gap-2">
                  {DURATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setDuration(opt.value)}
                      className={`px-5 py-2.5 text-sm font-body rounded-lg border transition-colors duration-200 ${
                        duration === opt.value
                          ? "bg-brand-accent/15 border-brand-accent text-brand-accent"
                          : "border-brand-border text-brand-textMuted hover:text-brand-text hover:border-brand-textMuted"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Instrumental toggle */}
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={instrumental}
                    onChange={(e) => setInstrumental(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-6 bg-brand-surface border border-brand-border rounded-full peer-checked:bg-brand-accent/30 peer-checked:border-brand-accent transition-colors duration-200" />
                  <div className="absolute top-0.5 left-0.5 w-5 h-5 bg-brand-textMuted rounded-full peer-checked:translate-x-4 peer-checked:bg-brand-accent transition-all duration-200" />
                </div>
                <span className="text-sm font-body text-brand-textMuted group-hover:text-brand-text transition-colors duration-200">
                  Instrumental only
                </span>
              </label>

              {/* Optional fields */}
              <div>
                <label
                  htmlFor="gen-title"
                  className="block text-sm font-body text-brand-textMuted mb-1.5"
                >
                  Title (Optional)
                </label>
                <input
                  id="gen-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="A name for this piece&#x2026;"
                  autoComplete="off"
                  className="w-full px-4 py-3 bg-brand-surface border border-brand-border rounded-xl text-brand-text font-body text-sm placeholder:text-brand-textMuted/40 transition-border-color duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-0 focus-visible:border-brand-accent"
                />
              </div>

              <div>
                <label
                  htmlFor="gen-message"
                  className="block text-sm font-body text-brand-textMuted mb-1.5"
                >
                  Message (Optional)
                </label>
                <textarea
                  id="gen-message"
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Shown on the playback page&#x2026;"
                  autoComplete="off"
                  className="w-full px-4 py-3 bg-brand-surface border border-brand-border rounded-xl text-brand-text font-body text-sm placeholder:text-brand-textMuted/40 resize-none transition-border-color duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-0 focus-visible:border-brand-accent"
                />
              </div>

              {/* Error */}
              {error && (
                <div
                  className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl"
                  role="alert"
                >
                  <p className="text-sm text-red-400 font-body">{error}</p>
                </div>
              )}

              {/* Generate button */}
              <button
                onClick={handleGenerate}
                disabled={!prompt.trim()}
                className="w-full py-4 bg-brand-accent hover:bg-brand-accentHover text-brand-bg font-body font-medium rounded-xl transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
              >
                Generate Music
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
