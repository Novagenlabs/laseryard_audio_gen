"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
}

export default function AudioRecorder({
  onRecordingComplete,
}: AudioRecorderProps) {
  const [state, setState] = useState<
    "idle" | "recording" | "paused" | "stopped"
  >("idle");
  const [elapsed, setElapsed] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const blobRef = useRef<Blob | null>(null);

  useEffect(() => {
    setIsSupported(
      typeof navigator !== "undefined" &&
        !!navigator.mediaDevices?.getUserMedia
    );
  }, []);

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Determine best supported MIME type
      let mimeType = "audio/webm;codecs=opus";
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/webm";
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/mp4";
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const baseMime = mimeType.split(";")[0];
        const blob = new Blob(chunksRef.current, { type: baseMime });
        blobRef.current = blob;
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setState("stopped");
        stopTimer();
      };

      mediaRecorder.start(250); // Collect chunks every 250ms
      setState("recording");
      setElapsed(0);
      startTimer();
    } catch {
      setIsSupported(false);
    }
  }, [startTimer, stopTimer]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state !== "inactive") {
      mediaRecorderRef.current?.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    stopTimer();
  }, [stopTimer]);

  const resetRecording = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    blobRef.current = null;
    setState("idle");
    setElapsed(0);
  }, [previewUrl]);

  const confirmRecording = useCallback(() => {
    if (blobRef.current) {
      onRecordingComplete(blobRef.current);
    }
  }, [onRecordingComplete]);

  useEffect(() => {
    return () => {
      stopTimer();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl, stopTimer]);

  const formatElapsed = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (!isSupported) {
    return (
      <div className="text-center py-12">
        <p className="text-brand-textMuted">
          Audio recording is not supported in this browser. Please use the file
          upload tab instead.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Animated waveform bars during recording */}
      {state === "recording" && (
        <div
          className="flex items-end gap-1 h-16"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="w-1.5 bg-brand-accent rounded-full animate-waveform-bar"
              style={{
                height: `${20 + Math.random() * 44}px`,
                animationDelay: `${i * 0.1}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Timer */}
      {(state === "recording" || state === "paused") && (
        <div className="tabular-nums text-4xl font-display text-brand-text" aria-live="polite">
          {formatElapsed(elapsed)}
        </div>
      )}

      {/* Preview */}
      {state === "stopped" && previewUrl && (
        <div className="w-full">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <audio
            src={previewUrl}
            controls
            className="w-full rounded-lg"
          />
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center gap-4">
        {state === "idle" && (
          <button
            onClick={startRecording}
            className="flex items-center gap-3 px-8 py-4 bg-red-600 hover:bg-red-500 text-white rounded-full font-body font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
            aria-label="Start recording"
          >
            <span
              className="w-3 h-3 rounded-full bg-white"
              aria-hidden="true"
            />
            Record
          </button>
        )}

        {state === "recording" && (
          <button
            onClick={stopRecording}
            className="flex items-center gap-3 px-8 py-4 bg-brand-surfaceLight hover:bg-brand-border text-brand-text rounded-full font-body font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
            aria-label="Stop recording"
          >
            <span
              className="w-3 h-3 rounded bg-red-500"
              aria-hidden="true"
            />
            Stop
          </button>
        )}

        {state === "stopped" && (
          <>
            <button
              onClick={resetRecording}
              className="px-6 py-3 border border-brand-border text-brand-textMuted hover:text-brand-text hover:border-brand-textMuted rounded-full font-body text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
              aria-label="Re-record audio"
            >
              Re-record
            </button>
            <button
              onClick={confirmRecording}
              className="px-8 py-3 bg-brand-accent hover:bg-brand-accentHover text-brand-bg rounded-full font-body font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-bg"
              aria-label="Use this recording"
            >
              Use This Recording
            </button>
          </>
        )}
      </div>
    </div>
  );
}
