"use client";

import { useState } from "react";

interface UploadSuccessProps {
  clipId: string;
  playbackUrl: string;
  qrCodeUrl: string;
  waveformUrl?: string | null;
}

export default function UploadSuccess({
  clipId,
  playbackUrl,
  qrCodeUrl,
  waveformUrl,
}: UploadSuccessProps) {
  const [copied, setCopied] = useState(false);

  const copyUrl = async () => {
    await navigator.clipboard.writeText(playbackUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="animate-slide-up flex flex-col items-center gap-8 py-8">
      {/* Success icon */}
      <div className="w-16 h-16 rounded-full bg-brand-accent/20 flex items-center justify-center">
        <svg
          className="w-8 h-8 text-brand-accent"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.5 12.75l6 6 9-13.5"
          />
        </svg>
      </div>

      <div className="text-center space-y-2">
        <h2 className="font-display text-2xl font-semibold text-brand-text">
          Audio Uploaded
        </h2>
        <p className="text-brand-textMuted font-body">
          Your audio memory is ready to share.
        </p>
      </div>

      {/* QR Code + Waveform side by side */}
      <div className="flex flex-col sm:flex-row items-center gap-6 w-full max-w-lg">
        {/* QR Code */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col items-center gap-4 flex-1">
          <p className="text-xs font-body text-brand-textMuted tracking-wider uppercase">
            QR Code
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrCodeUrl}
            alt={`QR code linking to audio playback at ${playbackUrl}`}
            width={200}
            height={200}
            className="rounded-lg"
          />
          <div className="flex gap-2">
            <a
              href={`${qrCodeUrl}?format=png&size=800`}
              download={`laseryard-qr-${clipId}.png`}
              className="px-4 py-2 text-sm font-body border border-brand-border text-brand-textMuted hover:text-brand-text hover:border-brand-textMuted rounded-lg transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
            >
              PNG
            </a>
            <a
              href={`${qrCodeUrl}?format=svg&size=800`}
              download={`laseryard-qr-${clipId}.svg`}
              className="px-4 py-2 text-sm font-body border border-brand-border text-brand-textMuted hover:text-brand-text hover:border-brand-textMuted rounded-lg transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
            >
              SVG
            </a>
          </div>
        </div>

        {/* Waveform */}
        {waveformUrl && (
          <div className="glass-panel rounded-2xl p-6 flex flex-col items-center gap-4 flex-1">
            <p className="text-xs font-body text-brand-textMuted tracking-wider uppercase">
              Waveform
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={waveformUrl}
              alt="Audio waveform visualization"
              className="rounded-lg w-full max-w-[200px]"
            />
            <a
              href={waveformUrl}
              download={`laseryard-waveform-${clipId}.svg`}
              className="px-4 py-2 text-sm font-body border border-brand-border text-brand-textMuted hover:text-brand-text hover:border-brand-textMuted rounded-lg transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
            >
              SVG
            </a>
          </div>
        )}
      </div>

      {/* Playback URL */}
      <div className="w-full max-w-md space-y-3">
        <label
          htmlFor="playback-url"
          className="block text-sm font-body text-brand-textMuted"
        >
          Playback Link
        </label>
        <div className="flex gap-2">
          <input
            id="playback-url"
            type="url"
            readOnly
            value={playbackUrl}
            className="flex-1 min-w-0 px-4 py-3 bg-brand-surface border border-brand-border rounded-lg text-brand-text font-body text-sm truncate focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-0"
            spellCheck={false}
            onClick={(e) => (e.target as HTMLInputElement).select()}
          />
          <button
            onClick={copyUrl}
            className="px-4 py-3 bg-brand-accent hover:bg-brand-accentHover text-brand-bg rounded-lg font-body text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
            aria-label="Copy playback link"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* Preview link */}
      <a
        href={`/p/${clipId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-brand-accent hover:text-brand-accentHover font-body text-sm transition-colors duration-200"
      >
        Preview Playback Page
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
          />
        </svg>
      </a>
    </div>
  );
}
