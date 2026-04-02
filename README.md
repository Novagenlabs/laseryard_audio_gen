# Laseryard Audio Gen

Audio memory preservation platform for [LaserYard](https://audio.laseryard.com). Upload audio files, record in-browser, or generate music with AI -- then receive a QR code for laser-engraving onto crystal keepsakes. Recipients scan the QR code to instantly hear the audio.

## How It Works

1. **Upload or Generate** -- Upload an audio file, record directly in the browser, or generate a custom track using AI (ElevenLabs).
2. **Get a QR Code** -- Each audio clip gets a unique playback URL and a QR code image.
3. **Engrave** -- The QR code is laser-engraved onto a crystal product.
4. **Listen** -- Recipients scan the code and hear the audio on a shareable playback page with waveform visualization.

## Tech Stack

- **Framework:** Next.js 14.2.35 (App Router, standalone output)
- **Frontend:** React 18, Tailwind CSS
- **Database:** Prisma + SQLite
- **AI Music:** ElevenLabs API (`@elevenlabs/elevenlabs-js`)
- **Audio Visualization:** WaveSurfer.js (`@wavesurfer/react`)
- **QR Codes:** `qrcode` (Node.js)
- **IDs:** CUID2 (`@paralleldrive/cuid2`)
- **Runtime:** Node.js 20, Docker (Alpine)

## Project Structure

```
src/
  app/
    page.tsx              # Landing page
    upload/               # Audio upload and browser recording
    generate/             # AI music generation (ElevenLabs)
    dashboard/            # Clip management dashboard
    p/[id]/               # Public shareable playback page
    api/
      upload/             # File upload handler
      generate/           # AI music generation endpoint
      clips/              # List and manage clips
      clips/[id]/         # Single clip operations
      audio/[id]/         # Stream audio files
      qr/[id]/            # Generate QR code images
      waveform/[id]/      # Generate waveform data
  components/
    AudioPlayer.tsx       # Playback with waveform display
    AudioRecorder.tsx     # In-browser audio recording
    UploadSuccess.tsx     # Post-upload confirmation with QR
  lib/
    prisma.ts             # Prisma client singleton
    elevenlabs.ts         # ElevenLabs API client
    waveform.ts           # Waveform generation utilities
prisma/
  schema.prisma           # AudioClip model (SQLite)
```

## Database Schema

The `AudioClip` model stores all audio metadata:

| Field        | Type     | Description                          |
|--------------|----------|--------------------------------------|
| id           | String   | CUID primary key                     |
| title        | String?  | Optional display title               |
| message      | String?  | Optional message shown on playback   |
| filename     | String   | Original uploaded filename           |
| storedPath   | String   | Path to file on disk                 |
| mimeType     | String   | Audio MIME type                      |
| fileSize     | Int      | File size in bytes                   |
| duration     | Float?   | Audio duration in seconds            |
| waveformPath | String?  | Path to generated waveform data      |
| source       | String   | "upload" or "generate"               |
| plays        | Int      | Playback count                       |
| createdAt    | DateTime | Creation timestamp                   |

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Local Development

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`. The database is auto-created on first run.

### Environment Variables

| Variable              | Required | Default                  | Description                        |
|-----------------------|----------|--------------------------|------------------------------------|
| `DATABASE_URL`        | No       | `file:./data/audio.db`   | SQLite database path               |
| `ELEVENLABS_API_KEY`  | No       | --                       | Required only for AI music generation |
| `NEXT_PUBLIC_BASE_URL`| No       | --                       | Public URL for QR code links       |

### Scripts

| Command         | Description                                          |
|-----------------|------------------------------------------------------|
| `npm run dev`   | Start development server                             |
| `npm run build` | Generate Prisma client and build for production      |
| `npm start`     | Push database schema and start production server     |
| `npm run lint`  | Run ESLint                                           |

## Docker Deployment

Build and run with Docker Compose:

```bash
docker compose up -d
```

This starts the app on port 3000 with persistent volumes for uploads and the SQLite database. The Docker image uses a multi-stage build (Node.js 20 Alpine) and includes ffmpeg for audio processing.

To configure, set environment variables in `docker-compose.yml`:

```yaml
environment:
  - DATABASE_URL=file:/app/data/audio.db
  - NEXT_PUBLIC_BASE_URL=https://audio.laseryard.com
```

## License

Private repository. All rights reserved.
