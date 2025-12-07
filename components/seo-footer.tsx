import Link from "next/link";

export function SEOFooter() {
  return (
    <footer className="mx-auto w-full max-w-5xl rounded-3xl border bg-card/90 px-6 py-8 text-[11px] text-muted-foreground shadow-none backdrop-blur">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div>
          <p className="font-semibold text-foreground mb-3">Image Tools</p>
          <div className="space-y-1.5">
            <Link href="/image-compress" className="block hover:text-foreground">Compress Images</Link>
            <Link href="/image-convert" className="block hover:text-foreground">Convert Images</Link>
            <div className="pt-2 space-y-1">
              <p className="text-[10px] font-medium text-foreground/80">Format Conversions:</p>
              <Link href="/image-convert?from=png&to=webp" className="block hover:text-foreground">PNG to WEBP</Link>
              <Link href="/image-convert?from=jpg&to=webp" className="block hover:text-foreground">JPG to WEBP</Link>
              <Link href="/image-convert?from=png&to=jpg" className="block hover:text-foreground">PNG to JPG</Link>
              <Link href="/image-convert?from=jpg&to=png" className="block hover:text-foreground">JPG to PNG</Link>
              <Link href="/image-convert?from=webp&to=jpg" className="block hover:text-foreground">WEBP to JPG</Link>
              <Link href="/image-convert?from=webp&to=png" className="block hover:text-foreground">WEBP to PNG</Link>
            </div>
          </div>
        </div>
        <div>
          <p className="font-semibold text-foreground mb-3">Audio Tools</p>
          <div className="space-y-1.5">
            <Link href="/audio-compress" className="block hover:text-foreground">Compress Audio</Link>
            <Link href="/audio-convert" className="block hover:text-foreground">Convert Audio</Link>
            <div className="pt-2 space-y-1">
              <p className="text-[10px] font-medium text-foreground/80">Format Conversions:</p>
              <Link href="/audio-convert?from=wav&to=mp3" className="block hover:text-foreground">WAV to MP3</Link>
              <Link href="/audio-convert?from=mp3&to=wav" className="block hover:text-foreground">MP3 to WAV</Link>
              <Link href="/audio-convert?from=wav&to=aac" className="block hover:text-foreground">WAV to AAC</Link>
              <Link href="/audio-convert?from=mp3&to=aac" className="block hover:text-foreground">MP3 to AAC</Link>
              <Link href="/audio-convert?from=flac&to=mp3" className="block hover:text-foreground">FLAC to MP3</Link>
              <Link href="/audio-convert?from=m4a&to=mp3" className="block hover:text-foreground">M4A to MP3</Link>
            </div>
          </div>
        </div>
        <div>
          <p className="font-semibold text-foreground mb-3">Video Tools</p>
          <div className="space-y-1.5">
            <Link href="/video-compress" className="block hover:text-foreground">Compress Video</Link>
            <Link href="/video-convert" className="block hover:text-foreground">Convert Video</Link>
            <div className="pt-2 space-y-1">
              <p className="text-[10px] font-medium text-foreground/80">Format Conversions:</p>
              <Link href="/video-convert?from=mp4&to=webm" className="block hover:text-foreground">MP4 to WEBM</Link>
              <Link href="/video-convert?from=webm&to=mp4" className="block hover:text-foreground">WEBM to MP4</Link>
              <Link href="/video-convert?from=mov&to=mp4" className="block hover:text-foreground">MOV to MP4</Link>
              <Link href="/video-convert?from=avi&to=mp4" className="block hover:text-foreground">AVI to MP4</Link>
              <Link href="/video-convert?from=mkv&to=mp4" className="block hover:text-foreground">MKV to MP4</Link>
              <Link href="/video-convert?from=mp4&to=mov" className="block hover:text-foreground">MP4 to MOV</Link>
            </div>
          </div>
        </div>
        <div>
          <p className="font-semibold text-foreground mb-3">Resources</p>
          <div className="space-y-1.5">
            <Link href="/blog" className="block hover:text-foreground">Blog & Guides</Link>
          </div>
        </div>
      </div>
      <div className="pt-6 border-t text-[10px] text-center text-muted-foreground/80">
        <p>
          Free image compression tool, free audio compression, free video compression.
          Offline image converter, offline audio converter, offline video converter.
          No server uploads, no data collection, completely private media processing.
          Compress JPEG, PNG, WEBP, MP3, WAV, MP4, WEBM files instantly in your browser.
        </p>
      </div>
    </footer>
  );
}

