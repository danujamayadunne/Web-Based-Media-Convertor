# Web Based Format Converter

Local-first media tools for compressing and converting images, audio, and video directly in the browser. Files never leave the device—processing and temporary storage use IndexedDB and in-memory blobs.

## Features
- Drag & drop on the home page with auto-routing for image/audio/video flows.
- Image compress/convert (WEBP, JPEG, PNG, AVIF, BMP, TIFF, GIF, ICO, SVG, HEIC/HEIF) with quality control.
- Video compress/convert using Mediabunny (MP4, WEBM, MOV, MKV, AVI, WMV, FLV, MPEG, 3GP, OGV) with CRF slider and 720p/1080p presets; includes video-to-audio.
- Audio UI for convert/compress with bitrate and format selection (current implementation is pass-through while the processing pipeline is being wired up).
- Offline & private: IndexedDB (`lib/file-storage.ts`) is used to hand files between pages; no server uploads or analytics.

## Quick Start
Prereq: Node 18+ (Next.js 16).

```bash
npm install
npm run dev
# visit http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

## How to Use
- Home page: drop one or more files. The app detects the media type and sends you to the correct flow.
- Direct routes:
  - Images: `/image-compress`, `/image-convert`, `/image-process`
  - Audio: `/audio-compress`, `/audio-convert`, `/audio-process`
  - Video: `/video-compress`, `/video-convert`, `/video-process`, `/video-to-audio`
- Configure output options (format, quality/bitrate/CRF, resolution) and download the processed result.

## Notes & Limitations
- Audio processing is currently a placeholder pass-through; UI and settings are in place for a full pipeline.
- Video processing relies on Mediabunny WASM in-browser; large files can still be resource-intensive.
- Files staged in IndexedDB are cleared after processing; refresh resets in-flight work.

## Stack
- Next.js 16 (App Router), React 19, TypeScript, Tailwind 4 + shadcn/ui components.
- Mediabunny for client-side video transcode; lucide-react icons; next-themes for theming.
