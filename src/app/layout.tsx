import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Timestamp Transcript - Turn Videos into Text with Timestamps",
  description:
    "Free browser-based speech-to-text transcription with timestamps. Supports MP4, MP3, WAV, M4A, and YouTube links. Fast and accurate multilingual Whisper AI, Hinglish conversion, and instant TXT/SRT export.",
  keywords: [
    "transcription",
    "timestamps",
    "whisper",
    "video to text",
    "hinglish",
    "youtube transcript",
    "srt generator"
  ]
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
