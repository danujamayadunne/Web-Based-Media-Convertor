"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

const IMAGE_FORMATS = [
  { label: "WEBP", mime: "image/webp", ext: "webp", supportsQuality: true },
  { label: "JPEG", mime: "image/jpeg", ext: "jpg", supportsQuality: true },
  { label: "PNG", mime: "image/png", ext: "png", supportsQuality: false },
  { label: "AVIF", mime: "image/avif", ext: "avif", supportsQuality: true },
  { label: "BMP", mime: "image/bmp", ext: "bmp", supportsQuality: false },
  { label: "TIFF", mime: "image/tiff", ext: "tiff", supportsQuality: false },
  { label: "GIF", mime: "image/gif", ext: "gif", supportsQuality: false },
  { label: "ICO", mime: "image/x-icon", ext: "ico", supportsQuality: false },
  { label: "SVG", mime: "image/svg+xml", ext: "svg", supportsQuality: false },
  { label: "HEIC", mime: "image/heic", ext: "heic", supportsQuality: false },
  { label: "HEIF", mime: "image/heif", ext: "heif", supportsQuality: false },
] as const;

interface ImageProcessorProps {
  mode: "convert" | "compress" | "process";
  defaultFormat?: string;
  defaultQuality?: number;
  title?: string;
  description?: string;
}

export function ImageProcessor({
  mode,
  defaultFormat,
  defaultQuality = mode === "compress" ? 75 : 85,
  title,
  description
}: ImageProcessorProps) {
  const [quality, setQuality] = useState<number>(defaultQuality);
  const [formatLabel, setFormatLabel] = useState<string>(defaultFormat || IMAGE_FORMATS[0].label);
  const [state, setState] = useState<ProcessState>("idle");
  const [progress, setProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [results, setResults] = useState<ProcessResult[]>([]);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [lastFiles, setLastFiles] = useState<File[]>([]);
  const [formatWarning, setFormatWarning] = useState<string | null>(null);

  const selectedFormat = useMemo(
    () => IMAGE_FORMATS.find((fmt) => fmt.label === formatLabel),
    [formatLabel],
  );

  useEffect(() => {
    const loadFiles = async () => {

      const storedFiles = sessionStorage.getItem("pendingFiles");
      if (storedFiles) {
        try {
          const filesMetadata = JSON.parse(storedFiles);
          const loadedFiles: File[] = [];

          for (const fileMetadata of filesMetadata) {
            if (fileMetadata.id) {
              const file = await getFile(fileMetadata.id);
              if (file) {
                const fileWithMetadata = new File([file], fileMetadata.name, { type: fileMetadata.type });
                loadedFiles.push(fileWithMetadata);
                await deleteFile(fileMetadata.id);
              }
            } else if (fileMetadata.data) {
              const res = await fetch(fileMetadata.data);
              const blob = await res.blob();
              const file = new File([blob], fileMetadata.name, { type: fileMetadata.type });
              loadedFiles.push(file);
            }
          }

          if (loadedFiles.length > 0) {
            setLastFiles(loadedFiles);
            setLastFile(loadedFiles[0]);
            sessionStorage.removeItem("pendingFiles");
            sessionStorage.removeItem("pendingFile");
          }
        } catch (err) {
          console.error("Failed to load files from storage:", err);
        }
      } else {

        const stored = sessionStorage.getItem("pendingFile");
        if (stored) {
          try {
            const fileMetadata = JSON.parse(stored);

            if (fileMetadata.id) {
              const file = await getFile(fileMetadata.id);
              if (file) {
                const fileWithMetadata = new File([file], fileMetadata.name, { type: fileMetadata.type });
                setLastFile(fileWithMetadata);
                setLastFiles([fileWithMetadata]);
                await deleteFile(fileMetadata.id);
                sessionStorage.removeItem("pendingFile");
              }
            } else if (fileMetadata.data) {
              fetch(fileMetadata.data)
                .then(res => res.blob())
                .then(blob => {
                  const file = new File([blob], fileMetadata.name, { type: fileMetadata.type });
                  setLastFile(file);
                  setLastFiles([file]);
                  sessionStorage.removeItem("pendingFile");
                });
            }
          } catch (err) {
            console.error("Failed to load file from storage:", err);
          }
        }
      }
    };
    loadFiles();
  }, []);

  useEffect(() => {
    if (lastFiles.length === 0 || !selectedFormat) return;
    let cancelled = false;
    const run = async () => {
      try {
        setState("processing");
        setProgress(0);
        setError(null);
        setFormatWarning(null);
        setResults([]);
        setResult(null);

        const processedResults: ProcessResult[] = [];

        for (let i = 0; i < lastFiles.length; i++) {
          if (cancelled) return;
          const file = lastFiles[i];
          const fileProgress = (i / lastFiles.length) * 80;
          setProgress(fileProgress);

          const processed = await processImage(
            file,
            quality,
            selectedFormat,
            (p) => setProgress(fileProgress + (p / 100) * (80 / lastFiles.length)),
            setFormatWarning
          );

          processedResults.push(processed);
        }

        if (cancelled) return;

        setResults(processedResults);
        setResult(processedResults[0]);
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
  }, [lastFiles, quality, selectedFormat]);

  const onReset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setError(null);
    if (result?.url) URL.revokeObjectURL(result.url);
    results.forEach(r => {
      if (r.url) URL.revokeObjectURL(r.url);
    });
    setResult(null);
    setResults([]);
    setLastFile(null);
    setLastFiles([]);
  }, [result, results]);

  const onDrop = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files).filter(f => f.type.startsWith("image/"));
    if (fileArray.length === 0) {
      setError("Please upload image files");
      return;
    }
    onReset();
    setLastFiles(fileArray);
    setLastFile(fileArray[0]);
  }, [onReset]);

  const prettySize = useCallback((bytes?: number) => {
    if (!bytes) return "";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
  }, []);

  const pageTitle = title || (mode === "compress"
    ? "Free Image Compression Tool"
    : mode === "convert"
      ? "Free Image Format Converter"
      : "Process Image - Compress & Convert");

  const pageDescription = description || (mode === "compress"
    ? "Reduce image file size without losing quality. Compress JPEG, PNG, and WEBP images instantly in your browser."
    : mode === "convert"
      ? "Convert images between WEBP, JPEG, PNG, AVIF, BMP, and TIFF formats. All processing happens locally in your browser."
      : "Convert format and compress in one step. Choose your output format and quality settings.");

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
                    {IMAGE_FORMATS.map((opt) => (
                      <Button
                        key={opt.label}
                        type="button"
                        variant={formatLabel === opt.label ? "default" : "outline"}
                        size="sm"
                        className="h-9 text-xs shadow-none"
                        onClick={() => setFormatLabel(opt.label)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                  {selectedFormat && !selectedFormat.supportsQuality && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Note: {selectedFormat.label} is lossless and won't compress further. For compression, use WEBP, JPEG, or AVIF.
                    </p>
                  )}
                </div>

                {mode !== "convert" && (
                  <div>
                    <Label className="text-xs font-medium mb-2">Quality / Compression</Label>
                    <Select
                      value={quality.toString()}
                      onValueChange={(value) => setQuality(Number(value))}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue placeholder="Select quality" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10% - Maximum Compression</SelectItem>
                        <SelectItem value="20">20% - Very High Compression</SelectItem>
                        <SelectItem value="30">30% - High Compression</SelectItem>
                        <SelectItem value="40">40% - Medium-High Compression</SelectItem>
                        <SelectItem value="50">50% - Medium Compression</SelectItem>
                        <SelectItem value="60">60% - Medium Quality</SelectItem>
                        <SelectItem value="70">70% - Good Quality (Recommended)</SelectItem>
                        <SelectItem value="80">80% - High Quality</SelectItem>
                        <SelectItem value="90">90% - Very High Quality</SelectItem>
                        <SelectItem value="100">100% - Maximum Quality</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      70–85% keeps photos looking great while cutting the size.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {lastFiles.length === 0 && <DropZone state={state} onDrop={onDrop} />}

            {/* {lastFiles.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  {lastFiles.length} file{lastFiles.length > 1 ? 's' : ''} ready to process
                </p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {lastFiles.map((file, idx) => (
                    <div key={idx} className="rounded-xl border bg-muted/40 p-3">
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">{prettySize(file.size)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )} */}

            <Separator className="my-5" />

            <div className="space-y-4">
              {state !== "idle" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{state === "processing" ? "Processing " + (lastFiles.length > 0 ? "(" + lastFiles.length + " files)" : "") + "…" : state === "done" ? "Ready" : "Error"}</span>
                    <span>{progress.toFixed(0)}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}

              {formatWarning && (
                <Alert>
                  <AlertTitle>Format Notice</AlertTitle>
                  <AlertDescription className="text-xs">{formatWarning}</AlertDescription>
                </Alert>
              )}

              {error && (
                <Alert variant="destructive">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription className="text-xs">{error}</AlertDescription>
                </Alert>
              )}

              {results.length > 0 && (
                <div className="space-y-3">
                  {results.map((res, idx) => (
                    <div key={idx} className="flex flex-col gap-3 rounded-xl border bg-muted/60 p-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:text-sm">
                      <div className="space-y-0.5">
                        <p className="font-medium">{res.file.name}</p>
                        <p className="text-muted-foreground">
                          {prettySize(res.originalSize)} → {prettySize(res.file.size)} · {res.file.type}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="gap-2" asChild>
                          <a href={res.url} download={res.file.name}>
                            <Download className="h-4 w-4" /> Download
                          </a>
                        </Button>
                      </div>
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" className="w-full text-xs text-muted-foreground" onClick={onReset}>
                    Reset & Upload New Files
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Card>

        <div className="space-y-6 text-sm text-muted-foreground">
          <div className="prose prose-sm max-w-none">
            <h2 className="text-xl font-semibold text-foreground mb-4">
              {mode === "compress"
                ? "Free Image Compression - Reduce File Size Without Quality Loss"
                : mode === "convert"
                  ? "Free Image Format Converter - Convert Between All Image Formats"
                  : "Free Image Processing Tool - Compress and Convert Images"}
            </h2>

            <p className="mb-4">
              {mode === "compress" ? (
                <>
                  Our <strong>free image compression tool</strong> allows you to reduce image file size instantly in your browser.
                  Compress JPEG, PNG, and WEBP images without uploading to any server. This <strong>offline image compressor</strong>
                  processes all files locally on your device, ensuring complete privacy and security. Perfect for reducing file sizes
                  for web use, email attachments, or storage optimization. Our <strong>local-first image compression</strong> tool
                  supports quality adjustment from 10% to 100%, giving you full control over the compression ratio and file size reduction.
                </>
              ) : mode === "convert" ? (
                <>
                  Convert images between WEBP, JPEG, PNG, AVIF, BMP, and TIFF formats with our <strong>free image format converter</strong>.
                  This <strong>offline image converter</strong> works entirely in your browser - no uploads, no server processing,
                  completely private. Whether you need to convert PNG to WEBP, JPG to PNG, or any other format combination,
                  our <strong>local-first image converter</strong> handles it instantly. All processing happens on your device,
                  ensuring your images never leave your computer.
                </>
              ) : (
                <>
                  Process images with our comprehensive <strong>free image processing tool</strong> that combines compression and
                  format conversion in one seamless workflow. This <strong>offline image processor</strong> allows you to compress
                  and convert images simultaneously, reducing file size while changing formats. Our <strong>local-first image processing</strong>
                  solution ensures all work happens in your browser - no uploads, no data collection, completely private and secure.
                </>
              )}
            </p>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Key Features of Our Free Image Tool
            </h3>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li><strong>100% Free Image Compression</strong> - No hidden fees, no subscriptions, completely free forever</li>
              <li><strong>Offline Image Processing</strong> - All compression and conversion happens locally in your browser</li>
              <li><strong>Privacy-First Design</strong> - No server uploads, no data collection, your images never leave your device</li>
              <li><strong>Multiple Format Support</strong> - Convert between WEBP, JPEG, PNG, AVIF, BMP, and TIFF formats</li>
              <li><strong>Quality Control</strong> - Adjustable quality settings from 10% to 100% for optimal file size reduction</li>
              <li><strong>Batch Processing</strong> - Upload and process multiple images simultaneously</li>
              <li><strong>No Registration Required</strong> - Start compressing and converting images immediately, no account needed</li>
              <li><strong>Fast Processing</strong> - Instant results with browser-accelerated image processing</li>
            </ul>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Popular Image Format Conversions
            </h3>
            <p className="mb-3">
              Our tool supports all major image format conversions including:
            </p>
            <ul className="list-disc list-inside space-y-2 mb-4">
              <li><strong>PNG to WEBP</strong> - Convert PNG images to modern WEBP format for better compression</li>
              <li><strong>JPG to WEBP</strong> - Transform JPEG files to WEBP for smaller file sizes</li>
              <li><strong>PNG to JPG</strong> - Convert PNG to JPEG for better compatibility and smaller sizes</li>
              <li><strong>JPG to PNG</strong> - Convert JPEG to PNG when you need lossless quality</li>
              <li><strong>WEBP to JPG</strong> - Convert WEBP back to JPEG for universal compatibility</li>
              <li><strong>WEBP to PNG</strong> - Convert WEBP to PNG for lossless format requirements</li>
              <li><strong>Any format to AVIF</strong> - Convert to next-generation AVIF format for maximum compression</li>
            </ul>

            <h3 className="text-lg font-semibold text-foreground mt-6 mb-3">
              Why Choose Our Free Image Compression Tool?
            </h3>
            <p className="mb-4">
              Unlike other image compression services that require uploading your files to their servers, our tool processes
              everything locally in your browser. This means <strong>zero privacy concerns</strong>, <strong>faster processing</strong>,
              and <strong>no file size limits</strong>. Whether you're compressing images for a website, reducing file sizes for email,
              or optimizing storage space, our <strong>free offline image compressor</strong> provides professional-grade results
              without any cost or privacy compromises.
            </p>

            <p className="mb-4">
              Our <strong>local-first image converter</strong> is perfect for photographers, web developers, content creators,
              and anyone who needs to process images quickly and securely. With support for all major image formats and
              adjustable quality settings, you have complete control over your image processing workflow.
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
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onDrop(e.target.files)} />
      <div className="rounded-full bg-background/80 px-3 py-1 text-[11px] font-medium tracking-wide text-muted-foreground shadow-sm">
        {state === "processing" ? "Processing…" : "Drop images or click to pick"}
      </div>
      <p className="max-w-xs text-xs text-muted-foreground">All processing happens in your browser. No uploads.</p>
    </div>
  );
}

function checkFormatSupport(mimeType: string): Promise<boolean> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      resolve(false);
      return;
    }
    ctx.fillRect(0, 0, 1, 1);
    canvas.toBlob(
      (blob) => {
        resolve(blob !== null && blob.type === mimeType);
      },
      mimeType,
      0.9,
    );
    setTimeout(() => resolve(false), 100);
  });
}

async function processImage(
  file: File,
  quality: number,
  format: (typeof IMAGE_FORMATS)[number],
  setProgress: (value: number) => void,
  setFormatWarning: (warning: string | null) => void,
): Promise<ProcessResult> {
  return new Promise(async (resolve, reject) => {
    const isSupported = await checkFormatSupport(format.mime);
    let actualFormat = format;

    if (format.mime === "image/webp" && !isSupported) {
      actualFormat = IMAGE_FORMATS.find(f => f.mime === "image/jpeg") || format;
      setFormatWarning(`WEBP encoding is not supported in Safari. Converted to JPEG instead for better compression.`);
    }

    if (format.mime === "image/avif" && !isSupported) {
      const webpFormat = IMAGE_FORMATS.find(f => f.mime === "image/webp");
      const webpSupported = webpFormat ? await checkFormatSupport("image/webp") : false;
      if (webpFormat && webpSupported) {
        actualFormat = webpFormat;
        setFormatWarning(`AVIF encoding is not supported in this browser. Converted to WEBP instead.`);
      } else {
        actualFormat = IMAGE_FORMATS.find(f => f.mime === "image/jpeg") || format;
        setFormatWarning(`AVIF encoding is not supported in this browser. Converted to JPEG instead.`);
      }
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }

        const maxDimension = quality < 50 ? 3840 : undefined;
        let width = img.width;
        let height = img.height;

        if (maxDimension && (width > maxDimension || height > maxDimension)) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = quality > 70 ? "high" : quality > 40 ? "medium" : "low";

        ctx.drawImage(img, 0, 0, width, height);
        setProgress(40);

        if (actualFormat.supportsQuality) {
          const qualityValue = Math.min(Math.max(quality / 100, 0.1), 1);
          const adjustedQuality = quality < 30 ? qualityValue * 0.7 : qualityValue;

          canvas.toBlob(
            (blob) => {
              if (!blob) {
                canvas.toBlob(
                  (fallbackBlob) => {
                    if (!fallbackBlob) {
                      reject(new Error(`Could not encode image as ${actualFormat.label}. This format may not be supported in your browser. Try JPEG instead.`));
                      return;
                    }
                    const ext = actualFormat.ext;
                    const name = file.name.replace(/\.[^.]+$/, "") + `.processed.${ext}`;
                    const outFile = new File([fallbackBlob], name, { type: actualFormat.mime });
                    const url = URL.createObjectURL(outFile);
                    setProgress(90);
                    resolve({ file: outFile, url, originalSize: file.size });
                  },
                  actualFormat.mime,
                );
                return;
              }
              const ext = actualFormat.ext;
              const name = file.name.replace(/\.[^.]+$/, "") + `.processed.${ext}`;
              const outFile = new File([blob], name, { type: actualFormat.mime });
              const url = URL.createObjectURL(outFile);
              setProgress(90);
              resolve({ file: outFile, url, originalSize: file.size });
            },
            actualFormat.mime,
            adjustedQuality,
          );
        } else {
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error(`Could not encode image as ${actualFormat.label}. This format may not be supported in your browser.`));
                return;
              }
              const ext = actualFormat.ext;
              const name = file.name.replace(/\.[^.]+$/, "") + `.processed.${ext}`;
              const outFile = new File([blob], name, { type: actualFormat.mime });
              const url = URL.createObjectURL(outFile);
              setProgress(90);
              resolve({ file: outFile, url, originalSize: file.size });
            },
            actualFormat.mime,
          );
        }
      };
      img.onerror = () => reject(new Error("Could not decode image. Please ensure it's a valid image file."));
      if (typeof reader.result === "string") {
        img.src = reader.result;
      } else {
        reject(new Error("Unexpected image data"));
      }
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

