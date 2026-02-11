import { spawn } from "child_process";
import fs from "fs/promises";
import path from "path";

const BAR_COUNT = 100;
const SVG_WIDTH = 800;
const SVG_HEIGHT = 200;
const BAR_WIDTH = 6;
const BAR_GAP = 2;
const BAR_RADIUS = 3;
const BAR_COLOR = "#d4a574";
const MIN_AMPLITUDE = 0.05;

function getPcmData(filePath: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const ffmpeg = spawn("ffmpeg", [
      "-i",
      filePath,
      "-f",
      "s16le",
      "-ac",
      "1",
      "-ar",
      "8000",
      "pipe:1",
    ]);

    ffmpeg.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
    ffmpeg.stderr.on("data", () => {
      // ffmpeg writes progress to stderr, ignore
    });
    ffmpeg.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg exited with code ${code}`));
      } else {
        resolve(Buffer.concat(chunks));
      }
    });
    ffmpeg.on("error", (err) => {
      reject(err);
    });
  });
}

function computePeaks(pcm: Buffer, barCount: number): number[] {
  const samples = new Int16Array(
    pcm.buffer,
    pcm.byteOffset,
    pcm.byteLength / 2
  );
  const blockSize = Math.floor(samples.length / barCount);
  if (blockSize === 0) return new Array(barCount).fill(MIN_AMPLITUDE);

  const peaks: number[] = [];
  for (let i = 0; i < barCount; i++) {
    let max = 0;
    const start = i * blockSize;
    const end = Math.min(start + blockSize, samples.length);
    for (let j = start; j < end; j++) {
      const abs = Math.abs(samples[j]);
      if (abs > max) max = abs;
    }
    peaks.push(max);
  }

  const maxPeak = Math.max(...peaks, 1);
  return peaks.map((p) => Math.max(p / maxPeak, MIN_AMPLITUDE));
}

function renderSvg(peaks: number[]): string {
  const totalBarWidth = BAR_WIDTH + BAR_GAP;
  const startX = (SVG_WIDTH - peaks.length * totalBarWidth + BAR_GAP) / 2;
  const centerY = SVG_HEIGHT / 2;

  const bars = peaks
    .map((peak, i) => {
      const barHeight = peak * (SVG_HEIGHT - 4);
      const x = startX + i * totalBarWidth;
      const y = centerY - barHeight / 2;
      return `<rect x="${x}" y="${y}" width="${BAR_WIDTH}" height="${barHeight}" rx="${BAR_RADIUS}" fill="${BAR_COLOR}"/>`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SVG_WIDTH} ${SVG_HEIGHT}" width="${SVG_WIDTH}" height="${SVG_HEIGHT}">
  ${bars}
</svg>`;
}

/**
 * Generate a waveform SVG from an audio file.
 * Returns the path to the written SVG file, or null if ffmpeg is unavailable.
 */
export async function generateWaveformSVG(
  audioPath: string,
  outputDir: string,
  id: string
): Promise<string | null> {
  try {
    const pcm = await getPcmData(audioPath);
    const peaks = computePeaks(pcm, BAR_COUNT);
    const svg = renderSvg(peaks);

    await fs.mkdir(outputDir, { recursive: true });
    const svgPath = path.join(outputDir, `${id}-waveform.svg`);
    await fs.writeFile(svgPath, svg, "utf-8");
    return svgPath;
  } catch (err) {
    // Gracefully skip if ffmpeg is not installed or fails
    console.warn("Waveform generation skipped:", (err as Error).message);
    return null;
  }
}
