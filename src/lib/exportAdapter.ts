import {
  downloadFile,
  formatTimestamp,
  generatePlainTextTranscript,
  generateSrtContent,
} from "@/lib/formatters";
import { TranscriptSegment } from "@/types";

export type TimestampGranularity = "line" | "30s" | "60s";
export type ExportFormat = "txt" | "srt" | "vtt" | "json" | "md";

export interface ExportSegmentInput {
  id: string | number;
  start: number;
  end: number;
  text: string;
}

export interface TranscriptChapter {
  index: number;
  start: number;
  end: number;
  youtubeTime: string;
  title: string;
  segments: ExportSegmentInput[];
}

export function groupSegmentsByGranularity(
  segments: ExportSegmentInput[],
  granularity: TimestampGranularity
): ExportSegmentInput[] {
  if (granularity === "line" || segments.length === 0) {
    return segments;
  }

  const interval = granularity === "30s" ? 30 : 60;
  const buckets = new Map<number, ExportSegmentInput[]>();

  for (const seg of segments) {
    const bucketKey = Math.floor(Math.max(0, seg.start) / interval);
    const list = buckets.get(bucketKey);
    if (list) {
      list.push(seg);
    } else {
      buckets.set(bucketKey, [seg]);
    }
  }

  return Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([bucketKey, items]) => ({
      id: `bucket-${bucketKey}`,
      start: items[0].start,
      end: items[items.length - 1].end,
      text: items
        .map((i) => i.text.trim())
        .filter(Boolean)
        .join(" "),
    }));
}

export function formatVttTime(seconds: number): string {
  const totalSeconds = Math.max(0, seconds);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  const millis = Math.floor((totalSeconds % 1) * 1000);

  const hh = String(hrs).padStart(2, "0");
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  const ms = String(millis).padStart(3, "0");

  return `${hh}:${mm}:${ss}.${ms}`;
}

export function formatYouTubeDescriptionTime(
  seconds: number,
  forceHours = false
): string {
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");

  if (hrs > 0 || forceHours) {
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function buildCopyPlainText(
  segments: ExportSegmentInput[],
  granularity: TimestampGranularity
): string {
  const grouped = groupSegmentsByGranularity(segments, granularity);
  return grouped
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join("\n\n");
}

export function buildCopyTimestampedText(
  segments: ExportSegmentInput[],
  granularity: TimestampGranularity,
  duration?: number
): string {
  const grouped = groupSegmentsByGranularity(segments, granularity);
  const asTranscriptSegments: TranscriptSegment[] = grouped.map((s) => ({
    id: s.id,
    start: s.start,
    end: s.end,
    text: s.text,
  }));
  return generatePlainTextTranscript(asTranscriptSegments, duration);
}

export function buildVttContent(segments: ExportSegmentInput[]): string {
  const cues = segments
    .map((seg, idx) => {
      const start = formatVttTime(seg.start);
      const end = formatVttTime(seg.end > seg.start ? seg.end : seg.start + 2);
      return `${idx + 1}\n${start} --> ${end}\n${seg.text.trim()}`;
    })
    .join("\n\n");

  return `WEBVTT\n\n${cues}\n`;
}

export function buildMarkdownContent(
  segments: ExportSegmentInput[],
  title: string,
  granularity: TimestampGranularity,
  duration?: number
): string {
  const grouped = groupSegmentsByGranularity(segments, granularity);
  const forceHours =
    (duration !== undefined && duration >= 3600) ||
    grouped.some((s) => s.end >= 3600);

  const lines = grouped.map(
    (seg) => `- **\`${formatTimestamp(seg.start, forceHours)}\`** ${seg.text.trim()}`
  );
  return `# ${title || "Transcript"}\n\n${lines.join("\n")}\n`;
}

export function buildJsonContent(
  segments: ExportSegmentInput[],
  title: string,
  granularity: TimestampGranularity
): string {
  const grouped = groupSegmentsByGranularity(segments, granularity);
  return JSON.stringify(
    {
      title: title || "Transcript",
      exportedAt: new Date().toISOString(),
      granularity,
      segments: grouped.map((s) => ({
        start: s.start,
        end: s.end,
        text: s.text.trim(),
      })),
    },
    null,
    2
  );
}

export function exportTranscriptFile(
  format: ExportFormat,
  segments: ExportSegmentInput[],
  title: string,
  granularity: TimestampGranularity,
  duration?: number
) {
  const slug = (title || "transcript")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "transcript";

  if (format === "txt") {
    const content = buildCopyTimestampedText(segments, granularity, duration);
    downloadFile(`${slug}.txt`, content, "text/plain;charset=utf-8");
    return;
  }

  if (format === "srt") {
    const grouped = groupSegmentsByGranularity(segments, granularity);
    const content = generateSrtContent(
      grouped.map((s) => ({ id: s.id, start: s.start, end: s.end, text: s.text })),
      duration
    );
    downloadFile(`${slug}.srt`, content, "application/x-subrip;charset=utf-8");
    return;
  }

  if (format === "vtt") {
    const grouped = groupSegmentsByGranularity(segments, granularity);
    const content = buildVttContent(grouped);
    downloadFile(`${slug}.vtt`, content, "text/vtt;charset=utf-8");
    return;
  }

  if (format === "json") {
    const content = buildJsonContent(segments, title, granularity);
    downloadFile(`${slug}.json`, content, "application/json;charset=utf-8");
    return;
  }

  const md = buildMarkdownContent(segments, title, granularity, duration);
  downloadFile(`${slug}.md`, md, "text/markdown;charset=utf-8");
}

function deriveChapterTitle(items: ExportSegmentInput[], chapterNum: number): string {
  const firstText = items
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ");

  if (!firstText) return `Section ${chapterNum}`;

  // Take first sentence or up to 7 words
  const sentence = firstText.split(/[.!?।]\s+/)[0] || firstText;
  const words = sentence.split(/\s+/).slice(0, 7);
  const raw = words.join(" ").replace(/[,:;]+$/, "");
  if (!raw) return `Section ${chapterNum}`;
  return words.length >= 7 && sentence.split(/\s+/).length > 7 ? `${raw}…` : raw;
}

export function buildChapters(
  segments: ExportSegmentInput[],
  blockSeconds = 120
): TranscriptChapter[] {
  if (segments.length === 0) return [];

  const forceHours = segments.some((s) => s.end >= 3600);
  const groups = new Map<number, ExportSegmentInput[]>();

  for (const seg of segments) {
    const idx = Math.floor(Math.max(0, seg.start) / blockSeconds);
    const existing = groups.get(idx);
    if (existing) {
      existing.push(seg);
    } else {
      groups.set(idx, [seg]);
    }
  }

  return Array.from(groups.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, items], i) => {
      const start = i === 0 && items[0].start < 10 ? 0 : items[0].start;
      return {
        index: i + 1,
        start,
        end: items[items.length - 1].end,
        youtubeTime: formatYouTubeDescriptionTime(start, forceHours),
        title: deriveChapterTitle(items, i + 1),
        segments: items,
      };
    });
}

export function generateYouTubeChaptersText(chapters: TranscriptChapter[]): string {
  return chapters.map((c) => `${c.youtubeTime} ${c.title}`).join("\n");
}
