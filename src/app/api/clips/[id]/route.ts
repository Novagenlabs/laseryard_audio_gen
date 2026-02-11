import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  const clip = await prisma.audioClip.findUnique({ where: { id } });
  if (!clip) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Delete audio file from disk
  try {
    await fs.unlink(clip.storedPath);
  } catch {
    // File may already be gone
  }

  // Delete waveform SVG from disk
  if (clip.waveformPath) {
    try {
      await fs.unlink(clip.waveformPath);
    } catch {
      // File may already be gone
    }
  }

  // Delete database record
  await prisma.audioClip.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
