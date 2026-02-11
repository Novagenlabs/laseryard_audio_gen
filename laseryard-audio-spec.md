# LaserYard Audio Service — Build Specification

## Project Overview

Build a self-hosted audio hosting and playback service for **LaserYard** (`audio.laseryard.com`). This service powers QR-code-engraved products (crystals, keepsakes) that play audio when scanned. Customers upload audio (file or browser recording), a unique playback URL + QR code is generated, the QR code gets laser-engraved onto the product, and recipients scan it to hear the audio instantly.

**Stack:** Next.js (App Router), Prisma + SQLite, local filesystem storage, wavesurfer.js for waveform visualization, `qrcode` npm package for QR generation. Deployed to Dokploy via Docker.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  audio.laseryard.com (Next.js App)                      │
│                                                          │
│  /                  → Landing / admin dashboard          │
│  /upload            → Upload or record audio (customer)  │
│  /p/[id]            → Public playback page (recipient)   │
│  /api/upload        → Handles file upload                │
│  /api/audio/[id]    → Streams audio file                 │
│  /api/qr/[id]       → Returns QR code image (PNG/SVG)    │
│                                                          │
│  Database: SQLite via Prisma                             │
│  Storage:  ./uploads/ directory (persistent volume)      │
└─────────────────────────────────────────────────────────┘
```

---

## Database Schema (Prisma + SQLite)

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model AudioClip {
  id          String   @id @default(cuid())
  title       String?          // Optional display title
  message     String?          // Optional short message shown on playback page
  filename    String           // Original filename
  storedPath  String           // Path to stored file on disk
  mimeType    String           // e.g. "audio/mpeg", "audio/webm", "audio/wav"
  fileSize    Int              // File size in bytes
  duration    Float?           // Duration in seconds (optional, extracted server-side if possible)
  createdAt   DateTime @default(now())
  plays       Int      @default(0) // Play counter
}
```

**Environment:** `DATABASE_URL="file:./dev.db"`

### Prisma Singleton Pattern (Important for Next.js)

Create `lib/prisma.ts`:
```ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const prisma = globalForPrisma.prisma || new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

---

## Core Features

### 1. Audio Upload (File Upload)

**Route:** `POST /api/upload`

- Accept audio files via `FormData` (MP3, WAV, M4A, OGG, WebM)
- Max file size: 50MB
- Validate MIME type server-side
- Generate a unique `cuid()` ID
- Store file to `./uploads/{id}.{ext}` (or `./uploads/{id}` with original extension preserved)
- Create database record with metadata
- Return the clip ID and playback URL

**Implementation notes:**
- Use Next.js App Router API route (`app/api/upload/route.ts`)
- Use `req.formData()` to parse the upload — no need for multer in App Router
- Convert the File to a Buffer and write with `fs.promises.writeFile()`
- Allowed MIME types: `audio/mpeg`, `audio/wav`, `audio/mp4`, `audio/x-m4a`, `audio/ogg`, `audio/webm`, `audio/aac`

```ts
// Pseudocode for app/api/upload/route.ts
export async function POST(req: Request) {
  const formData = await req.formData()
  const file = formData.get('audio') as File
  const title = formData.get('title') as string | null
  const message = formData.get('message') as string | null

  // Validate file exists and MIME type
  // Generate ID, determine extension from MIME
  // Write buffer to ./uploads/{id}.{ext}
  // Create Prisma record
  // Return { id, playbackUrl, qrCodeUrl }
}
```

### 2. Browser Audio Recording

**Client-side only** — uses the `MediaRecorder` API.

Key implementation details:
- Use `navigator.mediaDevices.getUserMedia({ audio: true })` to get mic stream
- Create `new MediaRecorder(stream)` — default codec is usually `audio/webm; codecs=opus`
- Collect chunks via `ondataavailable` event
- On stop, create a `Blob` from chunks
- Upload the Blob as a File via FormData to `/api/upload`

```ts
// Key client-side recording logic
const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
const mediaRecorder = new MediaRecorder(stream, {
  mimeType: 'audio/webm;codecs=opus' // widely supported
})
const chunks: Blob[] = []

mediaRecorder.ondataavailable = (e) => {
  if (e.data.size > 0) chunks.push(e.data)
}

mediaRecorder.onstop = () => {
  const blob = new Blob(chunks, { type: 'audio/webm' })
  // Upload blob via FormData
  const formData = new FormData()
  formData.append('audio', blob, `recording-${Date.now()}.webm`)
  fetch('/api/upload', { method: 'POST', body: formData })
}

mediaRecorder.start()
// Later: mediaRecorder.stop()
```

**UI considerations:**
- Show recording state (recording, paused, stopped)
- Show elapsed time while recording
- Allow preview/playback before uploading
- This MUST be a client component (`"use client"`) since it uses browser APIs
- Check for `navigator.mediaDevices` support and show fallback message if unsupported

### 3. Playback Page (`/p/[id]`)

**This is the most important page** — it's what recipients see when they scan the QR code.

**Route:** `app/p/[id]/page.tsx`

**Design goals:**
- Beautiful, minimal, mobile-first design
- Loads fast (this is a single audio clip, keep it lightweight)
- Shows: title (if set), message (if set), waveform visualization, large play button
- One tap to play — that's it
- No sign-up, no app download, no friction

**Audio Autoplay Policy (CRITICAL):**
Modern browsers block audio autoplay with sound unless the user has interacted with the page. You CANNOT auto-play audio on page load. The solution:

1. Load the page with a prominent, large **play button** (▶) centered on screen
2. On tap/click, call `audio.play()` — this satisfies the user interaction requirement
3. The experience feels "instant" because the page loads fast and the button is obvious

**Do NOT attempt to auto-play audio.** It will fail silently on iOS Safari, Chrome, Firefox, etc. The one-tap approach is the industry standard (Spotify, SoundCloud, etc. all do this for shared links).

**Waveform Visualization — use `wavesurfer.js`:**

Install: `npm install wavesurfer.js @wavesurfer/react`

```tsx
// Playback component (client component)
"use client"
import { useRef, useState, useCallback } from 'react'
import { useWavesurfer } from '@wavesurfer/react'

export default function AudioPlayer({ audioUrl, title, message }) {
  const containerRef = useRef(null)
  const { wavesurfer, isReady, isPlaying, currentTime } = useWavesurfer({
    container: containerRef,
    url: audioUrl,
    waveColor: '#4F4A85',       // Customize to brand
    progressColor: '#383351',
    height: 80,
    barWidth: 3,
    barRadius: 2,
    cursorWidth: 0,
  })

  const onPlayPause = useCallback(() => {
    wavesurfer && wavesurfer.playPause()
  }, [wavesurfer])

  return (
    <div>
      {title && <h1>{title}</h1>}
      {message && <p>{message}</p>}
      <div ref={containerRef} />
      <button onClick={onPlayPause}>
        {isPlaying ? 'Pause' : 'Play'}
      </button>
    </div>
  )
}
```

**Important:** `wavesurfer.js` uses browser APIs (Web Audio, Canvas) so it MUST be in a client component. It also doesn't work during SSR, so use dynamic import with `ssr: false`:

```tsx
import dynamic from 'next/dynamic'
const AudioPlayer = dynamic(() => import('@/components/AudioPlayer'), { ssr: false })
```

### 4. Audio Streaming API

**Route:** `GET /api/audio/[id]`

- Look up the clip by ID in the database
- Read the file from disk
- Set correct `Content-Type` header based on stored MIME type
- Support `Range` requests for seeking (important for mobile playback)
- Increment the `plays` counter

```ts
// app/api/audio/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import fs from 'fs'
import path from 'path'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const clip = await prisma.audioClip.findUnique({ where: { id: params.id } })
  if (!clip) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const filePath = path.resolve(clip.storedPath)
  const stat = fs.statSync(filePath)

  // Handle Range requests for seeking
  const range = req.headers.get('range')
  if (range) {
    const parts = range.replace(/bytes=/, '').split('-')
    const start = parseInt(parts[0], 10)
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1
    const chunkSize = end - start + 1

    const stream = fs.createReadStream(filePath, { start, end })
    return new Response(stream as any, {
      status: 206,
      headers: {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize.toString(),
        'Content-Type': clip.mimeType,
      },
    })
  }

  const fileBuffer = fs.readFileSync(filePath)

  // Increment play counter (fire-and-forget)
  prisma.audioClip.update({ where: { id: params.id }, data: { plays: { increment: 1 } } }).catch(() => {})

  return new Response(fileBuffer, {
    headers: {
      'Content-Type': clip.mimeType,
      'Content-Length': stat.size.toString(),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
```

### 5. QR Code Generation

**Route:** `GET /api/qr/[id]`

Install: `npm install qrcode`

- Generate a QR code that encodes the playback URL: `https://audio.laseryard.com/p/{id}`
- Return as PNG image or SVG
- Support query params for customization (size, format)

```ts
// app/api/qr/[id]/route.ts
import QRCode from 'qrcode'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://audio.laseryard.com'
  const playbackUrl = `${baseUrl}/p/${params.id}`

  const url = new URL(req.url)
  const format = url.searchParams.get('format') || 'png'
  const size = parseInt(url.searchParams.get('size') || '400')

  if (format === 'svg') {
    const svg = await QRCode.toString(playbackUrl, { type: 'svg', width: size })
    return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } })
  }

  const pngBuffer = await QRCode.toBuffer(playbackUrl, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'H', // High error correction — important for laser engraving
  })

  return new Response(pngBuffer, { headers: { 'Content-Type': 'image/png' } })
}
```

**QR Code notes for laser engraving:**
- Use `errorCorrectionLevel: 'H'` (highest) — laser engraving may introduce minor imperfections
- Keep URLs short — shorter URLs = simpler QR codes = easier to engrave
- The QR code should also be downloadable as SVG for clean vector engraving input

---

## Pages / Routes Summary

### Public Routes
| Route | Purpose |
|-------|---------|
| `/` | Landing page — brief info about the service |
| `/upload` | Upload page — file upload + browser recording |
| `/p/[id]` | Playback page — the page recipients see when scanning |

### API Routes
| Route | Method | Purpose |
|-------|--------|---------|
| `/api/upload` | POST | Accept audio file upload |
| `/api/audio/[id]` | GET | Stream audio file (supports Range requests) |
| `/api/qr/[id]` | GET | Generate QR code image |
| `/api/clips` | GET | List all clips (for admin/dashboard) |
| `/api/clips/[id]` | DELETE | Delete a clip |

### Admin / Dashboard (optional, can be basic)
| Route | Purpose |
|-------|---------|
| `/dashboard` | List all uploaded clips, play counts, QR download links |

---

## Upload Page UI (`/upload`)

Two-tab interface:

**Tab 1: Upload File**
- Drag-and-drop zone or file picker
- Accept: `.mp3, .wav, .m4a, .ogg, .webm, .aac`
- Max size: 50MB
- Optional title and message fields
- Upload button → shows progress → shows success with playback link + QR code

**Tab 2: Record Audio**
- Big record button (mic icon)
- Shows recording timer
- Stop button → preview playback
- Re-record or confirm & upload
- Optional title and message fields
- Upload → shows success with playback link + QR code

**After successful upload, show:**
- Playback URL (copyable)
- QR code image (downloadable as PNG and SVG)
- Preview button to test the playback page

---

## Dependencies

```json
{
  "dependencies": {
    "next": "^14",
    "react": "^18",
    "react-dom": "^18",
    "@prisma/client": "latest",
    "qrcode": "^1.5",
    "wavesurfer.js": "^7",
    "@wavesurfer/react": "^1",
    "cuid": "^3"
  },
  "devDependencies": {
    "prisma": "latest",
    "typescript": "^5",
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/qrcode": "^1",
    "tailwindcss": "^3",
    "autoprefixer": "^10",
    "postcss": "^8"
  }
}
```

---

## Styling

Use **Tailwind CSS**. The design should be:
- Clean, minimal, modern
- Mobile-first (most scans will be from phones)
- Dark theme with accent colors that complement the LaserYard brand
- The playback page (`/p/[id]`) should feel premium — like unwrapping a gift
- Large touch targets for mobile

---

## Docker & Dokploy Deployment

### next.config.js
```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
}
module.exports = nextConfig
```

The `output: 'standalone'` is critical for Docker deployment — it bundles the server into a minimal standalone output.

### Dockerfile

```dockerfile
FROM node:20-alpine AS base

# Install deps
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json* ./
COPY prisma ./prisma/
RUN npm ci
RUN npx prisma generate

# Build
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Production
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

RUN mkdir .next
RUN chown nextjs:nodejs .next

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@prisma ./node_modules/@prisma

# Create uploads directory
RUN mkdir -p /app/uploads && chown nextjs:nodejs /app/uploads

USER nextjs

EXPOSE 3000
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### docker-compose.yml (for Dokploy)

```yaml
version: '3.8'
services:
  audio:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=file:/app/data/audio.db
      - NEXT_PUBLIC_BASE_URL=https://audio.laseryard.com
    volumes:
      - audio-uploads:/app/uploads
      - audio-data:/app/data
    restart: unless-stopped

volumes:
  audio-uploads:
  audio-data:
```

### Dokploy Setup Notes
- In Dokploy, create a new service and connect it to the Git repo
- Set the build method to Docker (it will use the Dockerfile)
- Add a domain: `audio.laseryard.com`
- Enable SSL (Let's Encrypt auto-provisioned by Dokploy/Traefik)
- Configure persistent volumes for `./uploads` and `./data` (SQLite DB) — these MUST survive container restarts
- Set environment variables in Dokploy:
  - `DATABASE_URL=file:/app/data/audio.db`
  - `NEXT_PUBLIC_BASE_URL=https://audio.laseryard.com`

---

## Storage Strategy

For a self-hosted Dokploy setup, **local filesystem storage** is the simplest and cheapest approach:

- Audio files stored in `/app/uploads/` inside the container
- Mount this as a **Docker volume** so files persist across deployments
- SQLite database stored in `/app/data/` — also a persistent volume
- A 3-minute MP3 is ~3-5MB; even 10,000 clips would only be ~30-50GB

If the service scales beyond one server in the future, migrate storage to S3-compatible object storage (e.g., MinIO self-hosted, or Cloudflare R2, or AWS S3) and swap the file write/read logic. But for now, local is fine.

---

## Security Considerations

- **Rate limiting:** Add basic rate limiting on `/api/upload` (e.g., 10 uploads per hour per IP) to prevent abuse. Can use a simple in-memory counter or a middleware.
- **File validation:** Validate MIME type AND file headers (magic bytes) — don't trust the Content-Type header alone.
- **File size limit:** Enforce 50MB max both client-side and server-side.
- **No auth for playback:** The `/p/[id]` pages are public by design — anyone with the link (or QR code) can play.
- **Admin auth (optional):** If you add a dashboard, protect it with a simple password or basic auth. Not critical for MVP.
- **CUID IDs:** Using cuid() generates IDs that are not guessable/sequential — this provides basic obscurity for playback URLs.

---

## Key Technical Gotchas

1. **wavesurfer.js SSR:** It uses browser APIs (Web Audio, Canvas). MUST use `dynamic(() => import(...), { ssr: false })` in Next.js.

2. **MediaRecorder codec:** The default recording format varies by browser. Chrome usually records `audio/webm;codecs=opus`, Safari may use `audio/mp4`. Check `MediaRecorder.isTypeSupported()` and fall back gracefully.

3. **Audio Range requests:** Mobile browsers (especially Safari) require proper `Range` header support for audio seeking. The `/api/audio/[id]` route MUST handle Range requests.

4. **Autoplay is blocked:** Never attempt `audio.play()` without a user gesture. The playback page shows a play button; audio starts on tap. This is not a bug — it's browser policy.

5. **SQLite in Docker:** The SQLite database file must be on a persistent volume. If the container is rebuilt without volume persistence, you lose all data.

6. **Prisma generate in Docker:** Must run `npx prisma generate` during the Docker build AND ensure the generated client is copied to the production stage.

7. **CORS for audio:** If audio.laseryard.com serves audio files and the playback page is on the same domain, no CORS issues. But if you ever serve from a different subdomain, add appropriate CORS headers.

---

## MVP Scope (Build This First)

1. ✅ Prisma schema + SQLite setup
2. ✅ `/api/upload` — accept file uploads
3. ✅ `/upload` page — file upload UI (skip recording for MVP if needed)
4. ✅ `/api/audio/[id]` — stream audio with Range support
5. ✅ `/p/[id]` — playback page with wavesurfer.js
6. ✅ `/api/qr/[id]` — QR code generation
7. ✅ Dockerfile + docker-compose for Dokploy deployment
8. ✅ Success page after upload showing QR code + playback link

### Post-MVP
- Browser recording on upload page
- Admin dashboard with clip list, play counts, delete
- Analytics (play counts by day, device type)
- Custom branding on playback page per clip
- Expiration dates / lifetime management
- Audio format conversion (ffmpeg) to normalize all uploads to MP3
