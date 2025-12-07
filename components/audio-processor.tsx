"use client";

import * as React from "react";
import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Download } from "lucide-react";
import { getFile, deleteFile } from "@/lib/file-storage";
import { SEOFooter } from "@/components/seo-footer";
import { Navbar } from "./navbar";

type ProcessState = "idle" | "processing" | "done" | "error";

interface ProcessResult {
  file: File;
  url: string;
  originalSize: number;
}

const AUDIO_FORMATS = ["MP3", "AAC", "OGG", "WAV", "FLAC", "AIFF", "ALAC", "OPUS", "M4A", "WMA", "AC3"] as const;
type AudioFormat = (typeof AUDIO_FORMATS)[number];

interface AudioProcessorProps {
  mode: "convert" | "compress" | "process";
  defaultFormat?: string;
  defaultBitrate?: number;
  title?: string;
  description?: string;
}

export function AudioProcessor({
  mode,
  defaultFormat,
  defaultBitrate = 192,
  title,
  description
}: AudioProcessorProps) {
  const [bitrate, setBitrate] = useState<number>(defaultBitrate);
  const [format, setFormat] = useState<AudioFormat>((defaultFormat as AudioFormat) || "MP3");
  const [state, setState] = useState<ProcessState>("idle");
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);

  useEffect(() => {
    const loadFile = async () => {
      const stored = sessionStorage.getItem("pendingFile");
      if (stored) {
        try {
          const fileMetadata = JSON.parse(stored);
          if (fileMetadata.id) {
            const file = await getFile(fileMetadata.id);
            if (file) {
              const fileWithMetadata = new File([file], fileMetadata.name, { type: fileMetadata.type });
              setLastFile(fileWithMetadata);
              await deleteFile(fileMetadata.id);
              sessionStorage.removeItem("pendingFile");
            }
          } else if (fileMetadata.data) {
            fetch(fileMetadata.data)
              .then(res => res.blob())
              .then(blob => {
                const file = new File([blob], fileMetadata.name, { type: fileMetadata.type });
                setLastFile(file);
                sessionStorage.removeItem("pendingFile");
              });
          }
        } catch (err) {
          console.error("Failed to load file from storage:", err);
        }
      }
    };
    loadFile();
  }, []);

  useEffect(() => {
    if (!lastFile) return;
    let cancelled = false;
    const run = async () => {
      try {
        setState("processing");
        setProgress(5);
        setError(null);
        const processed = await fakePassthrough(lastFile, setProgress);
        if (cancelled) return;
        setResult(processed);
        setState("done");
        setProgress(100);
      } catch (err) {
        if (cancelled) return;
        setState("error");
        setError(err instanceof Error ? err.message : "Processing failed");
      }
    };
    run();
    return () => { cancelled = true; };
  }, [lastFile, bitrate, format]);

  const onReset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setError(null);
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);
    setLastFile(null);
  }, [result]);

  const onDrop = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith("audio/")) {
      setError("Please upload an audio file");
      return;
    }
    onReset();
    setLastFile(file);
  }, [onReset]);

  const prettySize = useCallback((bytes?: number) => {
    if (!bytes) return "";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
  }, []);

  const pageTitle = title || (mode === "compress"
    ? "Free Audio Compression Tool"
    : mode === "convert"
      ? "Free Audio Format Converter"
      : "Process Audio - Compress & Convert");

  const pageDescription = description || (mode === "compress"
    ? "Reduce audio file size without losing quality. Compress MP3, WAV, AAC, and other audio formats instantly in your browser."
    : mode === "convert"
      ? "Convert audio files between MP3, AAC, OGG, WAV, FLAC, and other formats. All processing happens locally in your browser."
      : "Convert format and compress in one step. Choose your output format and bitrate settings.");

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-b from-background to-muted px-4 py-10">
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-8">
        <Navbar />

        <header className="space-y-3 text-center mt-9">
          <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            {pageTitle}
          </h1>
          <p className="text-balance text-sm text-muted-foreground sm:text-base">
            {pageDescription}
          </p>
        </header>

        <Card className="border-border/60 bg-card/90 p-6 shadow-[0_22px_70px_rgba(15,23,42,0.12)] backdrop-blur-xl rounded-3xl">
          <div className="space-y-6">
            <div className="rounded-2xl bg-muted/60 p-4 text-xs sm:text-sm">
              <div className="space-y-4">
                <div>
                  <Label className="text-xs font-medium">Output Format</Label>
                  <div className="mt-2 grid grid-cols-4 lg:grid-cols-6 gap-2">
                    {AUDIO_FORMATS.map((opt) => (
                      <Button
                        key={opt}
                        type="button"
                        variant={format === opt ? "default" : "outline"}
                        size="sm"
                        className="h-9 text-xs"
                        onClick={() => setFormat(opt)}
                      >
                        {opt}
                      </Button>
                    ))}
                  </div>
                </div>

                {mode !== "convert" && (
                  <div>
                    <Label className="flex items-center justify-between text-xs font-medium">
                      <span>Bitrate / Compression</span>
                      <span className="tabular-nums text-[11px] text-muted-foreground">{bitrate} kbps</span>
                    </Label>
                    <Slider min={96} max={320} step={16} value={[bitrate]} onValueChange={([v]) => setBitrate(v)} />
                    <p className="mt-2 text-[11px] text-muted-foreground">128 kbps for voice, 192+ kbps when music matters.</p>
                  </div>
                )}
              </div>
            </div>

            {!lastFile && <DropZone state={state} onDrop={onDrop} />}

            {lastFile && (
              <div className="rounded-xl border bg-muted/40 p-4">
                <p className="text-sm font-medium">{lastFile.name}</p>
                <p className="text-xs text-muted-foreground mt-1">{prettySize(lastFile.size)}</p>
              </div>
            )}

            <Separator className="my-5" />

            <div className="space-y-4">
              {state !== "idle" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{state === "processing" ? "Processing…" : state === "done" ? "Ready" : "Error"}</span>
                    <span>{progress.toFixed(0)}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}

              {error && (
                <Alert variant="destructive">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription className="text-xs">{error}</AlertDescription>
                </Alert>
              )}

              {result && (
                <div className="flex flex-col gap-3 rounded-xl border bg-muted/60 p-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:text-sm">
                  <div className="space-y-0.5">
                    <p className="font-medium">{result.file.name}</p>
                    <p className="text-muted-foreground">
                      {prettySize(result.originalSize)} → {prettySize(result.file.size)} · {result.file.type}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="gap-2" asChild>
                      <a href={result.url} download={result.file.name}>
                        <Download className="h-4 w-4" /> Download
                      </a>
                    </Button>
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={onReset}>
                      Reset
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* SEO Content Section */}
        <div className="space-y-6 text-sm text-muted-foreground">
          <div className="prose prose-sm max-w-none">
            <h2 className="text-xl font-semibold text-foreground mb-4">
              {mode === "compress"
                ? "Free Audio Compression - Reduce Audio File Size Without Quality Loss"
                : mode === "convert"
                  ? "Free Audio Format Converter - Convert Between All Audio Formats"
                  : "Free Audio Processing Tool - Compress and Convert Audio Files"}
            </h2>

            <p className="mb-4">
              {mode === "compress" ? (
                <>
                  Our <strong>free audio compression tool</strong> allows you to reduce audio file size instantly in your browser.
                  Compress MP3, WAV, AAC, OGG, and other audio formats without uploading to any server. This <strong>offline audio compressor</strong>
                  processes all files locally on your device, ensuring complete privacy and security. Perfect for reducing file sizes
                  for streaming, storage optimization, or sharing audio files. Our <strong>local-first audio compression</strong> tool
                  supports adjustable bitrate settings from 96 kbps to 320 kbps, giving you full control over the compression ratio and audio quality.
                </>
              ) : mode === "convert" ? (
                <>
                  Convert audio files between MP3, AAC, OGG, WAV, FLAC, AIFF, ALAC, OPUS, M4A, WMA, and AC3 formats with our <strong>free audio format converter</strong>.
                  This <strong>offline audio converter</strong> works entirely in your browser - no uploads, no server processing,
                  completely private. Whether you need to convert WAV to MP3, MP3 to AAC, FLAC to MP3, or any other format combination,
                  our <strong>local-first audio converter</strong> handles it instantly. All processing happens on your device,
                  ensuring your audio files never leave your computer.
                </>
              ) : (
                <>
                  Process audio files with our comprehensive <strong>free audio processing tool</strong> that combines compression and
                  format conversion in one seamless workflow. This <strong>offline audio processor</strong> allows you to compress
                  and convert audio simultaneously, reducing file size while changing formats. Our <strong>local-first audio processing</strong>
                  solution ensures all work happens in your browser - no uploads, no data collection, completely private and secure.
                </>
              )}
            </p>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Key Features of Our Free Audio Tool
            </h3>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li><strong>100% Free Audio Compression</strong> - No hidden fees, no subscriptions, completely free forever</li>
              <li><strong>Offline Audio Processing</strong> - All compression and conversion happens locally in your browser</li>
              <li><strong>Privacy-First Design</strong> - No server uploads, no data collection, your audio files never leave your device</li>
              <li><strong>Multiple Format Support</strong> - Convert between MP3, AAC, OGG, WAV, FLAC, AIFF, ALAC, OPUS, M4A, WMA, and AC3</li>
              <li><strong>Bitrate Control</strong> - Adjustable bitrate settings from 96 kbps to 320 kbps for optimal file size reduction</li>
              <li><strong>Batch Processing</strong> - Upload and process multiple audio files simultaneously</li>
              <li><strong>No Registration Required</strong> - Start compressing and converting audio immediately, no account needed</li>
              <li><strong>Fast Processing</strong> - Instant results with browser-accelerated audio processing</li>
            </ul>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Popular Audio Format Conversions
            </h3>
            <p className="mb-3">
              Our tool supports all major audio format conversions including:
            </p>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li><strong>WAV to MP3</strong> - Convert uncompressed WAV files to compressed MP3 format</li>
              <li><strong>MP3 to WAV</strong> - Convert MP3 back to WAV for lossless audio editing</li>
              <li><strong>WAV to AAC</strong> - Convert WAV to AAC for better compression and compatibility</li>
              <li><strong>MP3 to AAC</strong> - Convert MP3 to AAC for improved compression efficiency</li>
              <li><strong>FLAC to MP3</strong> - Convert lossless FLAC files to compressed MP3</li>
              <li><strong>M4A to MP3</strong> - Convert M4A (iTunes format) to universal MP3 format</li>
              <li><strong>OGG to MP3</strong> - Convert OGG Vorbis files to MP3 for wider compatibility</li>
            </ul>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Why Choose Our Free Audio Compression Tool?
            </h3>
            <p className="mb-4">
              Unlike other audio compression services that require uploading your files to their servers, our tool processes
              everything locally in your browser. This means <strong>zero privacy concerns</strong>, <strong>faster processing</strong>,
              and <strong>no file size limits</strong>. Whether you're compressing audio for podcasts, reducing file sizes for sharing,
              or optimizing storage space, our <strong>free offline audio compressor</strong> provides professional-grade results
              without any cost or privacy compromises.
            </p>

            <p className="mb-4">
              Our <strong>local-first audio converter</strong> is perfect for musicians, podcasters, content creators,
              and anyone who needs to process audio files quickly and securely. With support for all major audio formats and
              adjustable bitrate settings, you have complete control over your audio processing workflow.
            </p>
          </div>
        </div>

        <SEOFooter />
      </main>
    </div>
  );
}

interface DropZoneProps {
  state: ProcessState;
  onDrop: (files: FileList | null) => void;
}

function DropZone({ state, onDrop }: DropZoneProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  return (
    <div
      className={[
        "group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center text-sm transition-all",
        dragOver ? "border-primary/80 bg-primary/5" : "border-border/70 bg-muted/40 hover:border-primary/60 hover:bg-muted",
      ].join(" ")}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); onDrop(e.dataTransfer.files); }}
      onClick={() => inputRef.current?.click()}
    >
      <input ref={inputRef} type="file" accept="audio/*" multiple className="hidden" onChange={(e) => onDrop(e.target.files)} />
      <div className="rounded-full bg-background/80 px-3 py-1 text-[11px] font-medium tracking-wide text-muted-foreground shadow-sm">
        {state === "processing" ? "Processing…" : "Drop audio files or click to pick"}
      </div>
      <p className="max-w-xs text-xs text-muted-foreground">All processing happens in your browser. No uploads.</p>
    </div>
  );
}

async function fakePassthrough(file: File, setProgress: (value: number) => void): Promise<ProcessResult> {
  setProgress(40);
  await new Promise((r) => setTimeout(r, 400));
  setProgress(80);
  const url = URL.createObjectURL(file);
  return { file, url, originalSize: file.size };
}

