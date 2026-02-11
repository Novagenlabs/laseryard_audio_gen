import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createId } from "@paralleldrive/cuid2";
import { generateWaveformSVG } from "@/lib/waveform";
import fs from "fs/promises";
import path from "path";

const ALLOWED_MIME_TYPES = [
  "audio/mpeg",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mp4",
  "audio/x-m4a",
  "audio/ogg",
  "audio/webm",
  "audio/aac",
];

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

const MIME_TO_EXT: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/aac": "aac",
};

// Simple in-memory rate limiter
const uploadCounts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = uploadCounts.get(ip);

  if (!entry || now > entry.resetAt) {
    uploadCounts.set(ip, { count: 1, resetAt: now + 3600000 }); // 1 hour window
    return false;
  }

  if (entry.count >= 10) return true;
  entry.count++;
  return false;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again later." },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("audio") as File | null;
    const title = (formData.get("title") as string) || null;
    const message = (formData.get("message") as string) || null;

    if (!file) {
      return NextResponse.json(
        { error: "No audio file provided." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}` },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 50MB." },
        { status: 400 }
      );
    }

    const id = createId();
    const ext = MIME_TO_EXT[file.type] || "bin";
    const filename = `${id}.${ext}`;
    const uploadsDir = path.join(process.cwd(), "uploads");

    await fs.mkdir(uploadsDir, { recursive: true });

    const storedPath = path.join(uploadsDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());

    // Validate magic bytes for common audio formats
    const isValid = validateMagicBytes(buffer, file.type);
    if (!isValid) {
      return NextResponse.json(
        { error: "File content does not match declared type." },
        { status: 400 }
      );
    }

    await fs.writeFile(storedPath, buffer);

    // Generate waveform SVG (non-blocking — gracefully skips if ffmpeg unavailable)
    const waveformPath = await generateWaveformSVG(storedPath, uploadsDir, id);

    const clip = await prisma.audioClip.create({
      data: {
        id,
        title,
        message,
        filename: file.name || filename,
        storedPath,
        mimeType: file.type,
        fileSize: file.size,
        waveformPath,
        source: "upload",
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
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }
}

function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;

  // MP3: starts with ID3 tag or sync bytes 0xFF 0xFB/0xF3/0xF2
  if (mimeType === "audio/mpeg") {
    if (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33)
      return true; // ID3
    if (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) return true; // Sync
    return false;
  }

  // WAV: RIFF header
  if (mimeType.includes("wav")) {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46
    ); // "RIFF"
  }

  // OGG: OggS
  if (mimeType === "audio/ogg") {
    return (
      buffer[0] === 0x4f &&
      buffer[1] === 0x67 &&
      buffer[2] === 0x67 &&
      buffer[3] === 0x53
    );
  }

  // WebM: starts with EBML header (0x1A 0x45 0xDF 0xA3)
  if (mimeType === "audio/webm") {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }

  // M4A/MP4/AAC: ftyp box or starts with 0x00
  if (
    mimeType === "audio/mp4" ||
    mimeType === "audio/x-m4a" ||
    mimeType === "audio/aac"
  ) {
    // Check for ftyp
    if (buffer.length >= 8) {
      const ftyp = buffer.slice(4, 8).toString("ascii");
      if (ftyp === "ftyp") return true;
    }
    // AAC raw ADTS: 0xFF 0xF1 or 0xFF 0xF9
    if (buffer[0] === 0xff && (buffer[1] & 0xf0) === 0xf0) return true;
    return false;
  }

  return true; // Allow unknown types through (they passed MIME check)
}
