import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL || "https://audio.laseryard.com";
  const playbackUrl = `${baseUrl}/p/${id}`;

  const url = new URL(req.url);
  const format = url.searchParams.get("format") || "png";
  const size = parseInt(url.searchParams.get("size") || "400", 10);

  try {
    if (format === "svg") {
      const svg = await QRCode.toString(playbackUrl, {
        type: "svg",
        width: size,
        margin: 2,
        errorCorrectionLevel: "H",
      });
      return new Response(svg, {
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    const pngBuffer = await QRCode.toBuffer(playbackUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#d4a574",
        light: "#0a0a0f",
      },
    });

    return new Response(new Uint8Array(pngBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    console.error("QR generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate QR code" },
      { status: 500 }
    );
  }
}
