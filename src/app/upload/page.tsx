"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import UploadSuccess from "@/components/UploadSuccess";

const AudioRecorder = dynamic(() => import("@/components/AudioRecorder"), {
  ssr: false,
});

type Tab = "upload" | "record";
type UploadState = "idle" | "uploading" | "success" | "error";

interface UploadResult {
  id: string;
  playbackUrl: string;
  qrCodeUrl: string;
  waveformUrl?: string | null;
}

const ACCEPTED_TYPES =
  ".mp3,.wav,.m4a,.ogg,.webm,.aac,audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/ogg,audio/webm,audio/aac";
const MAX_SIZE = 50 * 1024 * 1024;

export default function UploadPage() {
  const [tab, setTab] = useState<Tab>("upload");
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = useCallback(
    async (fileOrBlob: File | Blob) => {
      setUploadState("uploading");
      setError("");
      setProgress(0);

      const formData = new FormData();

      if (fileOrBlob instanceof File) {
        formData.append("audio", fileOrBlob);
      } else {
        formData.append(
          "audio",
          fileOrBlob,
          `recording-${Date.now()}.webm`
        );
      }

      if (title.trim()) formData.append("title", title.trim());
      if (message.trim()) formData.append("message", message.trim());

      try {
        // Simulate progress since fetch doesn't support upload progress natively
        const progressInterval = setInterval(() => {
          setProgress((p) => Math.min(p + 10, 90));
        }, 200);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        clearInterval(progressInterval);
        setProgress(100);

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Upload failed");
        }

        const data = await res.json();
        setResult(data);
        setUploadState("success");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Upload failed. Please try again."
        );
        setUploadState("error");
      }
    },
    [title, message]
  );

  const handleFileSelect = (file: File) => {
    if (file.size > MAX_SIZE) {
      setError("File too large. Maximum size is 50&nbsp;MB.");
      return;
    }
    setSelectedFile(file);
    setError("");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleRecordingComplete = (blob: Blob) => {
    uploadFile(blob);
  };

  const resetUpload = () => {
    setUploadState("idle");
    setResult(null);
    setSelectedFile(null);
    setError("");
    setProgress(0);
    setTitle("");
    setMessage("");
  };

  if (uploadState === "success" && result) {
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
                onClick={resetUpload}
                className="text-sm text-brand-textMuted hover:text-brand-text font-body transition-colors duration-200"
              >
                Upload Another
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
      </nav>

      <div className="flex-1 flex items-start justify-center px-6 py-12">
        <div className="w-full max-w-lg">
          <div className="text-center mb-10">
            <h1 className="font-display text-3xl font-semibold text-brand-text mb-2 text-balance">
              Create Audio Memory
            </h1>
            <p className="font-body text-brand-textMuted">
              Upload a file or record directly.
            </p>
          </div>

          {/* AI generate banner */}
          <Link
            href="/generate"
            className="block mb-8 p-4 bg-brand-surface/50 border border-brand-border rounded-xl text-center hover:border-brand-accent/40 transition-colors duration-200 group"
          >
            <span className="font-body text-sm text-brand-textMuted group-hover:text-brand-text transition-colors duration-200">
              Or generate music with AI{" "}
              <span className="text-brand-accent">&rarr;</span>
            </span>
          </Link>

          {/* Tabs */}
          <div className="flex mb-8 border-b border-brand-border" role="tablist">
            {(["upload", "record"] as Tab[]).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                aria-controls={`${t}-panel`}
                onClick={() => setTab(t)}
                className={`flex-1 py-3 font-body text-sm font-medium transition-colors duration-200 border-b-2 -mb-px ${
                  tab === t
                    ? "text-brand-accent border-brand-accent"
                    : "text-brand-textMuted border-transparent hover:text-brand-text"
                }`}
              >
                {t === "upload" ? "Upload File" : "Record Audio"}
              </button>
            ))}
          </div>

          {/* Upload Tab */}
          <div
            id="upload-panel"
            role="tabpanel"
            hidden={tab !== "upload"}
          >
            {/* Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Drop audio file here or click to browse"
              className={`
                relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
                transition-colors duration-200
                ${
                  dragOver
                    ? "border-brand-accent bg-brand-accent/5"
                    : "border-brand-border hover:border-brand-accent/40 hover:bg-brand-surface/50"
                }
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_TYPES}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect(file);
                }}
                className="sr-only"
                aria-label="Choose audio file"
                name="audio-file"
              />

              <div className="flex flex-col items-center gap-3">
                <svg
                  className={`w-10 h-10 transition-colors duration-200 ${
                    dragOver ? "text-brand-accent" : "text-brand-textMuted"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                  />
                </svg>
                <p className="font-body text-brand-textMuted">
                  Drop your audio file here, or{" "}
                  <span className="text-brand-accent">browse</span>
                </p>
                <p className="font-body text-xs text-brand-textMuted/60">
                  MP3, WAV, M4A, OGG, WebM, AAC &middot; Max 50&nbsp;MB
                </p>
              </div>
            </div>

            {/* Selected file */}
            {selectedFile && (
              <div className="mt-4 flex items-center gap-3 p-4 bg-brand-surface rounded-xl border border-brand-border">
                <svg
                  className="w-5 h-5 text-brand-accent flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z"
                  />
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="font-body text-sm text-brand-text truncate">
                    {selectedFile.name}
                  </p>
                  <p className="font-body text-xs text-brand-textMuted tabular-nums">
                    {(selectedFile.size / (1024 * 1024)).toFixed(1)}&nbsp;MB
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                  }}
                  aria-label="Remove selected file"
                  className="text-brand-textMuted hover:text-brand-text transition-colors duration-200"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>

          {/* Record Tab */}
          <div
            id="record-panel"
            role="tabpanel"
            hidden={tab !== "record"}
          >
            <AudioRecorder onRecordingComplete={handleRecordingComplete} />
          </div>

          {/* Title & Message fields (for upload tab) */}
          {tab === "upload" && (
            <div className="mt-8 space-y-4">
              <div>
                <label
                  htmlFor="clip-title"
                  className="block text-sm font-body text-brand-textMuted mb-1.5"
                >
                  Title (Optional)
                </label>
                <input
                  id="clip-title"
                  type="text"
                  name="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="A special message for you&#x2026;"
                  autoComplete="off"
                  className="w-full px-4 py-3 bg-brand-surface border border-brand-border rounded-xl text-brand-text font-body text-sm placeholder:text-brand-textMuted/40 transition-border-color duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-0 focus-visible:border-brand-accent"
                />
              </div>
              <div>
                <label
                  htmlFor="clip-message"
                  className="block text-sm font-body text-brand-textMuted mb-1.5"
                >
                  Message (Optional)
                </label>
                <textarea
                  id="clip-message"
                  name="message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Shown on the playback page&#x2026;"
                  autoComplete="off"
                  className="w-full px-4 py-3 bg-brand-surface border border-brand-border rounded-xl text-brand-text font-body text-sm placeholder:text-brand-textMuted/40 resize-none transition-border-color duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-0 focus-visible:border-brand-accent"
                />
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl"
              role="alert"
            >
              <p className="text-sm text-red-400 font-body">{error}</p>
            </div>
          )}

          {/* Upload button */}
          {tab === "upload" && selectedFile && uploadState !== "uploading" && (
            <button
              onClick={() => uploadFile(selectedFile)}
              className="mt-6 w-full py-4 bg-brand-accent hover:bg-brand-accentHover text-brand-bg font-body font-medium rounded-xl transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
            >
              Upload Audio
            </button>
          )}

          {/* Progress bar */}
          {uploadState === "uploading" && (
            <div className="mt-6 space-y-3">
              <div className="h-2 bg-brand-surface rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-accent rounded-full transition-[width] duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
              <p
                className="text-center text-sm text-brand-textMuted font-body"
                aria-live="polite"
              >
                Uploading&#x2026;
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
