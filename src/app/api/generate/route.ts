import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getElevenLabsClient } from "@/lib/elevenlabs";
import { generateWaveformSVG } from "@/lib/waveform";
import { createId } from "@paralleldrive/cuid2";
import fs from "fs/promises";
import path from "path";

export const maxDuration = 120;

// Stricter rate limit: 3 per hour per IP
const generateCounts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = generateCounts.get(ip);

  if (!entry || now > entry.resetAt) {
    generateCounts.set(ip, { count: 1, resetAt: now + 3600000 });
    return false;
  }

  if (entry.count >= 3) return true;
  entry.count++;
  return false;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Max 3 generations per hour." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const {
      prompt,
      title,
      message,
      duration = 30000,
      instrumental = false,
    } = body;

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "A prompt is required." },
        { status: 400 }
      );
    }

    if (prompt.length > 500) {
      return NextResponse.json(
        { error: "Prompt must be 500 characters or less." },
        { status: 400 }
      );
    }

    const allowedDurations = [15000, 30000, 60000];
    const musicLengthMs = allowedDurations.includes(duration) ? duration : 30000;

    const client = getElevenLabsClient();

    const stream = await client.music.compose({
      prompt,
      musicLengthMs,
      forceInstrumental: instrumental,
    });

    // Collect stream into buffer
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    const audioBuffer = Buffer.concat(chunks);

    const id = createId();
    const filename = `${id}.mp3`;
    const uploadsDir = path.join(process.cwd(), "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    const storedPath = path.join(uploadsDir, filename);
    await fs.writeFile(storedPath, audioBuffer);

    // Generate waveform SVG
    const waveformPath = await generateWaveformSVG(storedPath, uploadsDir, id);

    const clipTitle = title?.trim() || "AI Generated Music";

    const clip = await prisma.audioClip.create({
      data: {
        id,
        title: clipTitle,
        message: message?.trim() || null,
        filename,
        storedPath,
        mimeType: "audio/mpeg",
        fileSize: audioBuffer.length,
        waveformPath,
        source: "generated",
      },
    });

    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    return NextResponse.json({
      id: clip.id,
      playbackUrl: `${baseUrl}/p/${clip.id}`,
      qrCodeUrl: `${baseUrl}/api/qr/${clip.id}`,
      waveformUrl: waveformPath ? `${baseUrl}/api/waveform/${clip.id}` : null,
    });
  } catch (err) {
    console.error("Generate error:", err);
    const message =
      err instanceof Error ? err.message : "Generation failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
