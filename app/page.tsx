"use client";

import * as React from "react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Image as ImageIcon, Music, Video, FileUp, Music2 } from "lucide-react";
import { storeFiles } from "@/lib/file-storage";
import { SEOFooter } from "@/components/seo-footer";
import { Navbar } from "@/components/navbar";

export default function Home() {
  const onDrop = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    const fileArray = Array.from(files);

    try {

      const fileIds = await storeFiles(fileArray);

      const fileMetadata = fileArray.map((f, index) => ({
        id: fileIds[index],
        name: f.name,
        type: f.type,
        size: f.size,
      }));

      sessionStorage.setItem("pendingFiles", JSON.stringify(fileMetadata));
      sessionStorage.setItem("pendingFile", JSON.stringify(fileMetadata[0]));

      if (file.type.startsWith("image/")) {
        window.location.href = "/image-process";
      } else if (file.type.startsWith("audio/")) {
        window.location.href = "/audio-process";
      } else if (file.type.startsWith("video/")) {
        window.location.href = "/video-process";
      }
    } catch (error) {
      console.error("Failed to store files:", error);
      alert("Failed to store files. Please try again with smaller files or fewer files.");
    }
  }, []);


  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-b from-background to-muted px-4 py-10">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10">

        <Navbar />

        <header className="space-y-4 text-center mt-9">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            Free Local-First Media Tools
          </p>
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
            Compress & Convert Images, Audio & Video
            <br />
            <span className="text-muted-foreground">100% Free, & Offline</span>
          </h1>
          <p className="mx-auto max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
            Free media compression and offline media converter. Reduce file size without upload for video, audio and images.
            No server uploads, no data collection, completely free media compression tool.
          </p>
        </header>

        <Card className="border-border/60 bg-card/90 p-8 shadow-[0_22px_70px_rgba(15,23,42,0.12)] backdrop-blur-xl rounded-3xl">
          <div className="space-y-6">
            <div className="text-center space-y-3">
              <h2 className="text-xl font-semibold">Upload files to get started</h2>
              <p className="text-sm text-muted-foreground">
                Upload one or multiple files. We'll automatically detect the file type and take you to the process page
              </p>
            </div>
            <DropZone onDrop={onDrop} />
          </div>
        </Card>

        <div className="grid gap-6 sm:grid-cols-3">
          <Card className="p-6 rounded-2xl shadow-none">
            <ImageIcon className="h-8 w-8 text-primary mb-3" />
            <h3 className="font-semibold mb-2">Image Tools</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Compress and convert JPEG, PNG, WEBP images. Free image compression and format conversion.
            </p>
            <div className="flex flex-col gap-2">
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/image-compress">Compress Images</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/image-convert">Convert Images</Link>
              </Button>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl shadow-none">
            <Music className="h-8 w-8 text-primary mb-3" />
            <h3 className="font-semibold mb-2">Audio Tools</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Compress and convert MP3, WAV, AAC, OGG audio files. Free audio compression and format conversion.
            </p>
            <div className="flex flex-col gap-2">
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/audio-compress">Compress Audio</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/audio-convert">Convert Audio</Link>
              </Button>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl shadow-none">
            <Video className="h-8 w-8 text-primary mb-3" />
            <h3 className="font-semibold mb-2">Video Tools</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Compress and convert MP4, WEBM, MOV videos. Free video compression and format conversion.
            </p>
            <div className="flex flex-col gap-2">
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/video-compress">Compress Video</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/video-convert">Convert Video</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="justify-start">
                <Link href="/video-to-audio">Video to Audio</Link>
              </Button>
            </div>
          </Card>
        </div>

        <SEOFooter />
      </main>
    </div>
  );
}

interface DropZoneProps {
  onDrop: (files: FileList | null) => void;
}

function DropZone({ onDrop }: DropZoneProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  return (
    <div
      className={[
        "group relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-8 py-16 text-center transition-all",
        dragOver
          ? "border-primary/80 bg-primary/5"
          : "border-border/70 bg-muted/40 hover:border-primary/60 hover:bg-muted",
      ].join(" ")}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        onDrop(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*,audio/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => onDrop(e.target.files)}
      />

      <div className="rounded-full bg-background/80 p-4 shadow-sm">
        <FileUp className="h-8 w-8 text-muted-foreground" />
      </div>

      <div>
        <p className="text-base font-medium">Drop files here or click to upload</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Supports multiple images, audio, and video files
        </p>
      </div>

      <p className="max-w-md text-xs text-muted-foreground">
        All processing happens in your browser. No uploads. No data collection. Completely free and private.
      </p>
    </div>
  );
}
