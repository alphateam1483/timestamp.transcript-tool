import type { TranscriptSegment } from "../types/index";

/**
 * Format seconds into [mm:ss] or [hh:mm:ss] if longer than 1 hour.
 * Example: 42 -> "[00:42]", 3930 -> "[01:05:30]"
 */
export function formatTimestamp(seconds: number, forceHours = false): string {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");

  if (hrs > 0 || forceHours) {
    const hh = String(hrs).padStart(2, "0");
    return `[${hh}:${mm}:${ss}]`;
  }

  return `[${mm}:${ss}]`;
}

/**
 * Standard SRT timestamp formatter: 00:00:42,000
 */
export function formatSrtTime(seconds: number): string {
  const totalSeconds = Math.max(0, seconds);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  const millis = Math.floor((totalSeconds % 1) * 1000);

  const hh = String(hrs).padStart(2, "0");
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  const ms = String(millis).padStart(3, "0");

  return `${hh}:${mm}:${ss},${ms}`;
}

/**
 * Generates plain text export with timestamps on every single line.
 * Format: [00:42] Text here
 */
export function generatePlainTextTranscript(segments: TranscriptSegment[], videoDuration?: number): string {
  const forceHours = (videoDuration !== undefined && videoDuration >= 3600) ||
    segments.some((s) => s.end >= 3600);

  return segments
    .map((seg) => `${formatTimestamp(seg.start, forceHours)} ${seg.text.trim()}`)
    .join("\n");
}

/**
 * Generates SRT file content.
 * Follows SubRip standard format with time ranges and text including the timestamp label.
 */
export function generateSrtContent(segments: TranscriptSegment[], videoDuration?: number): string {
  const forceHours = (videoDuration !== undefined && videoDuration >= 3600) ||
    segments.some((s) => s.end >= 3600);

  return segments
    .map((seg, idx) => {
      const index = idx + 1;
      const start = formatSrtTime(seg.start);
      const end = formatSrtTime(seg.end > seg.start ? seg.end : seg.start + 2);
      const timestampTag = formatTimestamp(seg.start, forceHours);
      return `${index}\n${start} --> ${end}\n${timestampTag} ${seg.text.trim()}\n`;
    })
    .join("\n");
}

/**
 * Triggers a browser file download.
 */
export function downloadFile(filename: string, content: string, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

