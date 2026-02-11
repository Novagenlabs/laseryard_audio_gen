import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const clip = await prisma.audioClip.findUnique({
    where: { id: params.id },
    select: { waveformPath: true },
  });

  if (!clip?.waveformPath) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const svg = await fs.readFile(clip.waveformPath, "utf-8");
    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
