import { NextRequest, NextResponse } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";

const INNERTUBE_API_URL = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";
const INNERTUBE_CLIENT_VERSION = "20.10.38";
const INNERTUBE_USER_AGENT = `com.google.android.youtube/${INNERTUBE_CLIENT_VERSION} (Linux; U; Android 14)`;

interface CaptionTrack {
  baseUrl: string;
  name?: { simpleText?: string; runs?: Array<{ text: string }> };
  languageCode: string;
  kind?: string;
}

function extractVideoId(urlOrId: string): string | null {
  const clean = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return clean;
  }
  const match = clean.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i
  );
  return match ? match[1] : null;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&#([0-9]+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .trim();
}

async function getAvailableCaptionTracks(videoId: string): Promise<CaptionTrack[]> {
  try {
    const resp = await fetch(INNERTUBE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": INNERTUBE_USER_AGENT
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: "ANDROID",
            clientVersion: INNERTUBE_CLIENT_VERSION
          }
        },
        videoId
      }),
      next: { revalidate: 3600 }
    });

    if (resp.ok) {
      const data = await resp.json();
      const tracks = data?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
      if (Array.isArray(tracks) && tracks.length > 0) {
        return tracks;
      }
    }
  } catch (err) {
    console.warn("InnerTube fetch failed, will try web scraping fallback:", err);
  }

  // Fallback: scrape web page
  try {
    const webResp = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    const html = await webResp.text();
    const token = 'var ytInitialPlayerResponse = ';
    const idx = html.indexOf(token);
    if (idx !== -1) {
      const start = idx + token.length;
      let depth = 0;
      let jsonEnd = -1;
      for (let i = start; i < html.length; i++) {
        if (html[i] === '{') depth++;
        else if (html[i] === '}') {
          depth--;
          if (depth === 0) {
            jsonEnd = i + 1;
            break;
          }
        }
      }
      if (jsonEnd !== -1) {
        const parsed = JSON.parse(html.slice(start, jsonEnd));
        const tracks = parsed?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
        if (Array.isArray(tracks) && tracks.length > 0) {
          return tracks;
        }
      }
    }
  } catch (err) {
    console.warn("Web page caption tracks scrape failed:", err);
  }

  return [];
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const urlParam = searchParams.get("url");
  const langParam = searchParams.get("lang");

  if (!urlParam) {
    return NextResponse.json(
      { error: "INVALID_URL", message: "Please provide a valid YouTube URL." },
      { status: 400 }
    );
  }

  const videoId = extractVideoId(urlParam);
  if (!videoId) {
    return NextResponse.json(
      { error: "INVALID_URL", message: "Could not find a valid YouTube Video ID." },
      { status: 400 }
    );
  }

  try {
    // 1. Get available caption tracks
    const tracks = await getAvailableCaptionTracks(videoId);

    const availableLanguages = tracks.map((t) => ({
      code: t.languageCode,
      name:
        t.name?.simpleText ||
        t.name?.runs?.map((r) => r.text).join(" ") ||
        t.languageCode
    }));

    // Choose track
    let selectedTrack: CaptionTrack | undefined;
    if (langParam) {
      selectedTrack = tracks.find((t) => t.languageCode === langParam);
    }
    if (!selectedTrack && tracks.length > 0) {
      // Prefer English or first track
      selectedTrack = tracks.find((t) => t.languageCode.startsWith("en")) || tracks[0];
    }

    // If we have a track baseUrl, fetch and parse its XML transcript
    if (selectedTrack?.baseUrl) {
      const xmlResp = await fetch(selectedTrack.baseUrl);
      const xmlText = await xmlResp.text();

      const regex = /<text start="([^"]*)" dur="([^"]*)">([^<]*)<\/text>/g;
      const segments: Array<{
        id: number;
        start: number;
        end: number;
        text: string;
      }> = [];

      let match;
      let counter = 0;
      while ((match = regex.exec(xmlText)) !== null) {
        const start = parseFloat(match[1]);
        const dur = parseFloat(match[2]);
        const text = decodeHtmlEntities(match[3]);

        if (text) {
          segments.push({
            id: ++counter,
            start: Math.round(start * 10) / 10,
            end: Math.round((start + dur) * 10) / 10,
            text
          });
        }
      }

      if (segments.length > 0) {
        return NextResponse.json({
          success: true,
          videoId,
          selectedLanguage: selectedTrack.languageCode,
          languages: availableLanguages,
          segments
        });
      }
    }

    // 2. Fallback to youtube-transcript library fetchTranscript
    try {
      const items = await YoutubeTranscript.fetchTranscript(videoId, {
        lang: langParam || undefined
      });

      if (Array.isArray(items) && items.length > 0) {
        const segments = items.map((it, idx) => ({
          id: idx + 1,
          start: Math.round(it.offset / 100) / 10,
          end: Math.round((it.offset + it.duration) / 100) / 10,
          text: decodeHtmlEntities(it.text)
        }));

        return NextResponse.json({
          success: true,
          videoId,
          selectedLanguage: langParam || "default",
          languages: availableLanguages.length > 0 ? availableLanguages : [{ code: "default", name: "Default" }],
          segments
        });
      }
    } catch {
      // Captions not available via library either
    }

    // No captions available
    return NextResponse.json(
      {
        error: "NO_CAPTIONS",
        message:
          "This video has no captions. Try downloading it and using the Upload tab instead."
      },
      { status: 404 }
    );
  } catch (error: unknown) {
    const err = error as Error;
    console.error("YouTube transcript route error:", err);
    return NextResponse.json(
      {
        error: "NO_CAPTIONS",
        message:
          "This video has no captions. Try downloading it and using the Upload tab instead."
      },
      { status: 404 }
    );
  }
}

