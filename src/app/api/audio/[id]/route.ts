import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  const clip = await prisma.audioClip.findUnique({ where: { id } });
  if (!clip) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const filePath = path.resolve(clip.storedPath);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { error: "Audio file not found on disk" },
      { status: 404 }
    );
  }

  const stat = fs.statSync(filePath);
  const range = req.headers.get("range");

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = end - start + 1;

    const stream = fs.createReadStream(filePath, { start, end });

    // Increment play counter on first range request (start === 0)
    if (start === 0) {
      prisma.audioClip
        .update({ where: { id }, data: { plays: { increment: 1 } } })
        .catch(() => {});
    }

    // @ts-expect-error ReadStream is compatible with ReadableStream for Response
    return new Response(stream, {
      status: 206,
      headers: {
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunkSize.toString(),
        "Content-Type": clip.mimeType,
      },
    });
  }

  const fileBuffer = fs.readFileSync(filePath);

  // Increment play counter
  prisma.audioClip
    .update({ where: { id }, data: { plays: { increment: 1 } } })
    .catch(() => {});

  return new Response(fileBuffer, {
    headers: {
      "Content-Type": clip.mimeType,
      "Content-Length": stat.size.toString(),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
