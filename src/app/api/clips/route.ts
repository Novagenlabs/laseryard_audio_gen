import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const clips = await prisma.audioClip.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      filename: true,
      mimeType: true,
      fileSize: true,
      duration: true,
      plays: true,
      createdAt: true,
      source: true,
      waveformPath: true,
    },
  });

  return NextResponse.json(clips);
}
