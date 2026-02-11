import { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import dynamic from "next/dynamic";
import Link from "next/link";

const AudioPlayer = dynamic(() => import("@/components/AudioPlayer"), {
  ssr: false,
  loading: () => (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center gap-8 animate-pulse">
      <div className="h-10 w-48 bg-brand-surface rounded" />
      <div className="w-24 h-24 rounded-full bg-brand-surface" />
      <div className="w-full h-20 bg-brand-surface rounded-lg" />
    </div>
  ),
});

interface PageProps {
  params: { id: string };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const clip = await prisma.audioClip.findUnique({
    where: { id: params.id },
    select: { title: true, message: true },
  });

  if (!clip) return { title: "Not Found" };

  return {
    title: clip.title
      ? `${clip.title} — LaserYard Audio`
      : "LaserYard Audio",
    description: clip.message || "Listen to this audio memory.",
    openGraph: {
      title: clip.title || "LaserYard Audio",
      description: clip.message || "Listen to this audio memory.",
    },
  };
}

export default async function PlaybackPage({ params }: PageProps) {
  const clip = await prisma.audioClip.findUnique({
    where: { id: params.id },
  });

  if (!clip) notFound();

  const audioUrl = `/api/audio/${clip.id}`;
  const hasWaveform = !!clip.waveformPath;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16 relative">
      {/* Subtle top glow for the playback page */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(212, 165, 116, 0.08) 0%, transparent 60%)",
        }}
        aria-hidden="true"
      />

      {/* Brand mark */}
      <div className="mb-16">
        <Link
          href="/"
          className="font-display text-sm tracking-[0.3em] uppercase text-brand-accentMuted hover:text-brand-accent transition-colors duration-200"
        >
          LaserYard
        </Link>
      </div>

      {/* Decorative waveform */}
      {hasWaveform && (
        <div className="w-full max-w-lg mx-auto mb-6 opacity-20" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/waveform/${clip.id}`}
            alt=""
            className="w-full h-12 object-contain"
          />
        </div>
      )}

      {/* Player */}
      <div className="w-full animate-slide-up" style={{ animationDelay: "0.1s" }}>
        <AudioPlayer
          audioUrl={audioUrl}
          title={clip.title}
          message={clip.message}
        />
      </div>

      {/* Bottom tagline */}
      <div className="mt-20 text-center">
        <p className="text-xs text-brand-textMuted/40 font-body">
          A sound memory by{" "}
          <Link
            href="/"
            className="text-brand-accentMuted hover:text-brand-accent transition-colors duration-200"
          >
            LaserYard
          </Link>
        </p>
      </div>
    </main>
  );
}
