"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { useWavesurfer } from "@wavesurfer/react";

interface AudioPlayerProps {
  audioUrl: string;
  title?: string | null;
  message?: string | null;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function AudioPlayer({
  audioUrl,
  title,
  message,
}: AudioPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [duration, setDuration] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  const { wavesurfer, isReady, isPlaying, currentTime } = useWavesurfer({
    container: containerRef,
    url: audioUrl,
    waveColor: "#3d3650",
    progressColor: "#d4a574",
    height: 80,
    barWidth: 3,
    barGap: 2,
    barRadius: 3,
    cursorWidth: 0,
    normalize: true,
  });

  useEffect(() => {
    if (wavesurfer) {
      wavesurfer.on("ready", () => {
        setDuration(wavesurfer.getDuration());
      });
    }
  }, [wavesurfer]);

  const onPlayPause = useCallback(() => {
    if (wavesurfer) {
      wavesurfer.playPause();
      if (!hasStarted) setHasStarted(true);
    }
  }, [wavesurfer, hasStarted]);

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-8">
      {/* Title & Message */}
      <div className="text-center space-y-3">
        {title && (
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-brand-text text-balance">
            {title}
          </h1>
        )}
        {message && (
          <p className="font-body text-brand-textMuted text-lg leading-relaxed max-w-md mx-auto text-pretty">
            {message}
          </p>
        )}
      </div>

      {/* Play Button */}
      <button
        onClick={onPlayPause}
        disabled={!isReady}
        aria-label={isPlaying ? "Pause audio" : "Play audio"}
        className={`
          relative w-24 h-24 rounded-full flex items-center justify-center
          transition-transform transition-shadow duration-300 ease-out
          ${
            isReady
              ? "bg-brand-accent hover:bg-brand-accentHover hover:scale-105 active:scale-95"
              : "bg-brand-surfaceLight"
          }
          ${isPlaying ? "animate-pulse-glow" : ""}
          focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg
        `}
      >
        {!isReady ? (
          <svg
            className="w-8 h-8 text-brand-textMuted animate-spin"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : isPlaying ? (
          <svg
            className="w-8 h-8 text-brand-bg"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg
            className="w-8 h-8 text-brand-bg ml-1"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M8 5.14v14.72a1 1 0 001.5.86l11-7.36a1 1 0 000-1.72l-11-7.36A1 1 0 008 5.14z" />
          </svg>
        )}
      </button>

      {/* Waveform */}
      <div className="w-full px-4">
        <div
          ref={containerRef}
          className={`w-full transition-opacity duration-500 ${
            isReady ? "opacity-100" : "opacity-30"
          }`}
        />
      </div>

      {/* Time Display */}
      <div className="flex items-center gap-3 font-body text-sm tabular-nums">
        <span className="text-brand-accent">{formatTime(currentTime)}</span>
        <div className="w-px h-3 bg-brand-border" aria-hidden="true" />
        <span className="text-brand-textMuted">{formatTime(duration)}</span>
      </div>

      {/* Initial prompt */}
      {!hasStarted && isReady && (
        <p
          className="text-brand-textMuted text-sm animate-fade-in"
          aria-live="polite"
        >
          Tap play to listen
        </p>
      )}
    </div>
  );
}
