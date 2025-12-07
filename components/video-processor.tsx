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
import { Input, ALL_FORMATS, BlobSource, Output, BufferTarget, Mp4OutputFormat, WebMOutputFormat, Conversion, QUALITY_VERY_LOW, QUALITY_LOW, QUALITY_MEDIUM, QUALITY_HIGH, QUALITY_VERY_HIGH } from "mediabunny";
import { getFile, deleteFile } from "@/lib/file-storage";
import { SEOFooter } from "@/components/seo-footer";
import { Navbar } from "./navbar";

type ProcessState = "idle" | "processing" | "done" | "error";

interface ProcessResult {
  file: File;
  url: string;
  originalSize: number;
}

const VIDEO_FORMATS = ["MP4", "WEBM", "MOV", "MKV", "AVI", "WMV", "FLV", "MPEG", "3GP", "OGV"] as const;
type VideoFormat = (typeof VIDEO_FORMATS)[number];

interface VideoProcessorProps {
  mode: "convert" | "compress" | "process";
  defaultFormat?: string;
  defaultResolution?: "720p" | "1080p";
  defaultCrf?: number;
  title?: string;
  description?: string;
}

export function VideoProcessor({
  mode,
  defaultFormat,
  defaultResolution = "720p",
  defaultCrf = 24,
  title,
  description
}: VideoProcessorProps) {
  const [resolution, setResolution] = useState<"720p" | "1080p">(defaultResolution);
  const [crf, setCrf] = useState<number>(defaultCrf);
  const [format, setFormat] = useState<VideoFormat>((defaultFormat as VideoFormat) || "MP4");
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
        const processed = await processVideoWithMediabunny(lastFile, format, resolution, crf, setProgress);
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
  }, [lastFile, format, resolution, crf]);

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
    if (!file.type.startsWith("video/")) {
      setError("Please upload a video file");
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
    ? "Free Video Compression Tool"
    : mode === "convert"
      ? "Free Video Format Converter"
      : "Process Video - Compress & Convert");

  const pageDescription = description || (mode === "compress"
    ? "Reduce video file size without losing quality. Compress MP4, WEBM, MOV videos instantly in your browser."
    : mode === "convert"
      ? "Convert video files between MP4, WEBM, MOV, MKV, AVI, and other formats. All processing happens locally in your browser."
      : "Convert format and compress in one step. Choose your output format, resolution, and compression settings.");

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
                    {VIDEO_FORMATS.map((opt) => (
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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs font-medium">Resolution</Label>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant={resolution === "720p" ? "default" : "outline"}
                          size="sm"
                          className="h-10 text-xs"
                          onClick={() => setResolution("720p")}
                        >
                          1280 × 720
                        </Button>
                        <Button
                          type="button"
                          variant={resolution === "1080p" ? "default" : "outline"}
                          size="sm"
                          className="h-10 text-xs"
                          onClick={() => setResolution("1080p")}
                        >
                          1920 × 1080
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label className="flex items-center justify-between text-xs font-medium mb-2 mt-1">
                        <span>Compression (CRF)</span>
                        <span className="tabular-nums text-[11px] text-muted-foreground">{crf}</span>
                      </Label>
                      <Slider min={18} max={32} step={1} value={[crf]} onValueChange={([v]) => setCrf(v)} />
                      <p className="mt-2 text-[11px] text-muted-foreground">Lower = better quality. 24 is a solid setting.</p>
                    </div>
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

        <div className="space-y-6 text-sm text-muted-foreground">
          <div className="prose prose-sm max-w-none">
            <h2 className="text-xl font-semibold text-foreground mb-4">
              {mode === "compress"
                ? "Free Video Compression - Reduce Video File Size Without Quality Loss"
                : mode === "convert"
                  ? "Free Video Format Converter - Convert Between All Video Formats"
                  : "Free Video Processing Tool - Compress and Convert Video Files"}
            </h2>

            <p className="mb-4">
              {mode === "compress" ? (
                <>
                  Our <strong>free video compression tool</strong> allows you to reduce video file size instantly in your browser.
                  Compress MP4, WEBM, MOV, MKV, AVI, and other video formats without uploading to any server. This <strong>offline video compressor</strong>
                  processes all files locally on your device using advanced MediaBunny technology, ensuring complete privacy and security.
                  Perfect for reducing file sizes for web use, social media, or storage optimization. Our <strong>local-first video compression</strong> tool
                  supports resolution adjustment (720p, 1080p) and CRF quality settings, giving you full control over the compression ratio and file size reduction.
                </>
              ) : mode === "convert" ? (
                <>
                  Convert video files between MP4, WEBM, MOV, MKV, AVI, WMV, FLV, MPEG, 3GP, and OGV formats with our <strong>free video format converter</strong>.
                  This <strong>offline video converter</strong> works entirely in your browser using MediaBunny - no uploads, no server processing,
                  completely private. Whether you need to convert MP4 to WEBM, MOV to MP4, AVI to MP4, MKV to MP4, or any other format combination,
                  our <strong>local-first video converter</strong> handles it instantly. All processing happens on your device,
                  ensuring your video files never leave your computer.
                </>
              ) : (
                <>
                  Process video files with our comprehensive <strong>free video processing tool</strong> that combines compression and
                  format conversion in one seamless workflow. This <strong>offline video processor</strong> allows you to compress
                  and convert videos simultaneously, reducing file size while changing formats. Our <strong>local-first video processing</strong>
                  solution ensures all work happens in your browser using MediaBunny technology - no uploads, no data collection, completely private and secure.
                </>
              )}
            </p>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Key Features of Our Free Video Tool
            </h3>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li><strong>100% Free Video Compression</strong> - No hidden fees, no subscriptions, completely free forever</li>
              <li><strong>Offline Video Processing</strong> - All compression and conversion happens locally in your browser</li>
              <li><strong>Privacy-First Design</strong> - No server uploads, no data collection, your video files never leave your device</li>
              <li><strong>Multiple Format Support</strong> - Convert between MP4, WEBM, MOV, MKV, AVI, WMV, FLV, MPEG, 3GP, and OGV</li>
              <li><strong>Resolution Control</strong> - Adjustable resolution settings (720p, 1080p) for optimal file size reduction</li>
              <li><strong>Quality Settings</strong> - CRF (Constant Rate Factor) control from 18 to 32 for fine-tuned compression</li>
              <li><strong>Batch Processing</strong> - Upload and process multiple video files simultaneously</li>
              <li><strong>No Registration Required</strong> - Start compressing and converting videos immediately, no account needed</li>
              <li><strong>Fast Processing</strong> - Instant results with browser-accelerated video processing using MediaBunny</li>
            </ul>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Popular Video Format Conversions
            </h3>
            <p className="mb-3">
              Our tool supports all major video format conversions including:
            </p>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li><strong>MP4 to WEBM</strong> - Convert MP4 videos to WEBM format for web optimization</li>
              <li><strong>WEBM to MP4</strong> - Convert WEBM back to MP4 for universal compatibility</li>
              <li><strong>MOV to MP4</strong> - Convert QuickTime MOV files to MP4 format</li>
              <li><strong>AVI to MP4</strong> - Convert AVI videos to modern MP4 format</li>
              <li><strong>MKV to MP4</strong> - Convert MKV container to MP4 for better compatibility</li>
              <li><strong>MP4 to MOV</strong> - Convert MP4 to MOV for Apple device compatibility</li>
              <li><strong>WMV to MP4</strong> - Convert Windows Media Video to MP4 format</li>
            </ul>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Why Choose Our Free Video Compression Tool?
            </h3>
            <p className="mb-4">
              Unlike other video compression services that require uploading your files to their servers, our tool processes
              everything locally in your browser using MediaBunny technology. This means <strong>zero privacy concerns</strong>,
              <strong>faster processing</strong>, and <strong>no file size limits</strong>. Whether you're compressing videos for
              a website, reducing file sizes for social media, or optimizing storage space, our <strong>free offline video compressor</strong>
              provides professional-grade results without any cost or privacy compromises.
            </p>

            <p className="mb-4">
              Our <strong>local-first video converter</strong> is perfect for video editors, content creators, YouTubers,
              and anyone who needs to process video files quickly and securely. With support for all major video formats,
              adjustable resolution and quality settings, you have complete control over your video processing workflow.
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
      <input ref={inputRef} type="file" accept="video/*" multiple className="hidden" onChange={(e) => onDrop(e.target.files)} />
      <div className="rounded-full bg-background/80 px-3 py-1 text-[11px] font-medium tracking-wide text-muted-foreground shadow-sm">
        {state === "processing" ? "Processing…" : "Drop videos or click to pick"}
      </div>
      <p className="max-w-xs text-xs text-muted-foreground">All processing happens in your browser. No uploads.</p>
    </div>
  );
}

async function processVideoWithMediabunny(
  file: File,
  format: VideoFormat,
  resolution: "720p" | "1080p",
  crf: number,
  setProgress: (value: number) => void,
): Promise<ProcessResult> {
  try {
    setProgress(5);
    const source = new BlobSource(file);
    const input = new Input({ source, formats: ALL_FORMATS });
    const originalSize = await source.getSize();
    setProgress(10);

    const outputFormat = format === "WEBM" || format === "OGV"
      ? new WebMOutputFormat()
      : new Mp4OutputFormat();
    const output = new Output({ target: new BufferTarget(), format: outputFormat });
    setProgress(15);

    const width = resolution === "720p" ? 1280 : 1920;
    let quality: typeof QUALITY_VERY_LOW | typeof QUALITY_LOW | typeof QUALITY_MEDIUM | typeof QUALITY_HIGH | typeof QUALITY_VERY_HIGH;
    if (crf <= 20) quality = QUALITY_VERY_HIGH;
    else if (crf <= 22) quality = QUALITY_HIGH;
    else if (crf <= 26) quality = QUALITY_MEDIUM;
    else if (crf <= 28) quality = QUALITY_LOW;
    else quality = QUALITY_VERY_LOW;

    const conversion = await Conversion.init({
      input,
      output,
      video: { width, bitrate: quality },
      audio: { bitrate: 128e3 },
    });

    setProgress(20);
    conversion.onProgress = (newProgress) => {
      setProgress(20 + newProgress * 75);
    };

    await conversion.execute();
    setProgress(95);

    const buffer = output.target.buffer;
    if (!buffer) throw new Error("Conversion completed but no output buffer was created");

    const mimeType = output.format.mimeType;
    const fileExtension = output.format.fileExtension;
    const blob = new Blob([buffer], { type: mimeType });
    const name = file.name.replace(/\.[^.]+$/, "") + `.processed.${fileExtension}`;
    const outFile = new File([blob], name, { type: mimeType });
    const url = URL.createObjectURL(outFile);

    setProgress(100);
    return { file: outFile, url, originalSize };
  } catch (err) {
    console.error("Mediabunny processing error:", err);
    throw new Error(err instanceof Error ? `Video processing failed: ${err.message}` : "Video processing failed.");
  }
}

