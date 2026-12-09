import type { Metadata } from "next";
import { Syne, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Timestamp Transcript — Studio Console",
  description:
    "Turn YouTube links and local audio or video files into accurate, clickable timestamped transcripts. In-browser Whisper AI, Indic script switching, and instant TXT/SRT/VTT/JSON/Markdown export.",
  keywords: [
    "transcription",
    "timestamps",
    "whisper",
    "video to text",
    "hinglish",
    "youtube transcript",
    "srt generator",
    "vtt generator",
  ],
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem("tt_theme");
    var theme = stored === "light" || stored === "dark" ? stored : "dark";
    document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "dark");
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${syne.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink font-sans selection:bg-accent selection:text-accent-ink">
        {children}
      </body>
    </html>
  );
}
