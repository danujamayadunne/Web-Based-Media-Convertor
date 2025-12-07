import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteName = "Web Based Media Converter and Compressor";
const siteUrl = "http://localhost:3000";
const siteTitle =
  "Free Web Based Media Converter and Compressor";
const siteDescription =
  "Free web based media converter and compressor. Reduce file size without upload for video, audio and images.";

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  applicationName: siteName,
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  keywords: [
    "free media compression",
    "offline media converter",
    "reduce file size without upload",
    "local video converter",
    "local audio converter",
    "local image converter",
    "local video/audio/image converter",
    "privacy friendly compressor",
    "browser based media converter",
  ],
  openGraph: {
    type: "website",
    url: siteUrl,
    title: siteTitle,
    siteName,
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
        {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
