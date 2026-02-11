"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface Clip {
  id: string;
  title: string | null;
  filename: string;
  mimeType: string;
  fileSize: number;
  duration: number | null;
  plays: number;
  createdAt: string;
  source: string;
  waveformPath: string | null;
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}\u00A0B`;
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toFixed(1)}\u00A0KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}\u00A0MB`;
}

export default function DashboardPage() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchClips = useCallback(async () => {
    try {
      const res = await fetch("/api/clips");
      if (res.ok) {
        const data = await res.json();
        setClips(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClips();
  }, [fetchClips]);

  const deleteClip = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/clips/${id}`, { method: "DELETE" });
      if (res.ok) {
        setClips((prev) => prev.filter((c) => c.id !== id));
      }
    } finally {
      setDeletingId(null);
    }
  };

  const baseUrl =
    typeof window !== "undefined" ? window.location.origin : "";

  return (
    <main className="min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-6 border-b border-brand-border/50">
        <Link
          href="/"
          className="font-display text-xl text-brand-text tracking-wide"
        >
          LaserYard <span className="text-brand-accent">Audio</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/generate"
            className="px-5 py-2.5 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/10 text-sm font-body font-medium rounded-full transition-colors duration-200"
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

      <div className="flex-1 px-6 md:px-12 py-10 max-w-6xl mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-semibold text-brand-text">
              Dashboard
            </h1>
            <p className="font-body text-sm text-brand-textMuted mt-1">
              {clips.length} {clips.length === 1 ? "clip" : "clips"} uploaded
            </p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-20 bg-brand-surface rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : clips.length === 0 ? (
          <div className="text-center py-20">
            <svg
              className="w-12 h-12 text-brand-textMuted/30 mx-auto mb-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z"
              />
            </svg>
            <p className="text-brand-textMuted font-body">
              No audio clips yet.
            </p>
            <Link
              href="/upload"
              className="inline-block mt-4 text-brand-accent hover:text-brand-accentHover font-body text-sm transition-colors duration-200"
            >
              Upload your first clip
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {clips.map((clip) => (
              <div
                key={clip.id}
                className="glass-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-body text-brand-text font-medium truncate">
                      {clip.title || clip.filename}
                    </h3>
                    {clip.source === "generated" && (
                      <span className="flex-shrink-0 px-2 py-0.5 text-[10px] font-body font-medium uppercase tracking-wider bg-brand-accent/15 text-brand-accent rounded-full">
                        AI
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5">
                    <span className="text-xs text-brand-textMuted font-body tabular-nums">
                      {formatSize(clip.fileSize)}
                    </span>
                    <span
                      className="w-1 h-1 rounded-full bg-brand-border"
                      aria-hidden="true"
                    />
                    <span className="text-xs text-brand-textMuted font-body tabular-nums">
                      {clip.plays} {clip.plays === 1 ? "play" : "plays"}
                    </span>
                    <span
                      className="w-1 h-1 rounded-full bg-brand-border"
                      aria-hidden="true"
                    />
                    <span className="text-xs text-brand-textMuted font-body">
                      {formatDate(clip.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Waveform thumbnail */}
                {clip.waveformPath && (
                  <div className="flex-shrink-0 hidden sm:block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/waveform/${clip.id}`}
                      alt=""
                      className="w-24 h-8 opacity-50 rounded"
                      aria-hidden="true"
                    />
                  </div>
                )}

                {/* QR thumbnail */}
                <div className="flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/qr/${clip.id}?size=64`}
                    alt={`QR code for ${clip.title || clip.filename}`}
                    width={48}
                    height={48}
                    className="rounded"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <a
                    href={`/p/${clip.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 text-xs font-body text-brand-accent border border-brand-accent/30 rounded-lg hover:bg-brand-accent/10 transition-colors duration-200"
                    aria-label={`Open playback page for ${clip.title || clip.filename}`}
                  >
                    Play
                  </a>
                  <a
                    href={`/api/qr/${clip.id}?format=png&size=800`}
                    download={`qr-${clip.id}.png`}
                    className="px-3 py-1.5 text-xs font-body text-brand-textMuted border border-brand-border rounded-lg hover:text-brand-text hover:border-brand-textMuted transition-colors duration-200"
                    aria-label={`Download QR code for ${clip.title || clip.filename}`}
                  >
                    QR
                  </a>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `${baseUrl}/p/${clip.id}`
                      );
                    }}
                    className="px-3 py-1.5 text-xs font-body text-brand-textMuted border border-brand-border rounded-lg hover:text-brand-text hover:border-brand-textMuted transition-colors duration-200"
                    aria-label={`Copy link for ${clip.title || clip.filename}`}
                  >
                    Copy
                  </button>
                  <button
                    onClick={() => deleteClip(clip.id)}
                    disabled={deletingId === clip.id}
                    className="px-3 py-1.5 text-xs font-body text-red-400/70 border border-red-400/20 rounded-lg hover:text-red-400 hover:border-red-400/40 transition-colors duration-200 disabled:opacity-50"
                    aria-label={`Delete ${clip.title || clip.filename}`}
                  >
                    {deletingId === clip.id ? "Deleting\u2026" : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
