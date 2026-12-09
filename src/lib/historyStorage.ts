import { TranscriptSegment, YouTubeLanguageTrack } from "@/types";

export interface HistoryEntry {
  id: string;
  title: string;
  date: string;
  duration: number;
  sourceType: "youtube" | "upload";
  youtubeUrl?: string;
  youtubeVideoId?: string;
  youtubeLanguages?: YouTubeLanguageTrack[];
  selectedYoutubeLang?: string;
  originalLanguageSetting?: string;
  segments: TranscriptSegment[];
}

const HISTORY_STORAGE_KEY = "tt_transcript_history_v1";
const MAX_HISTORY_ITEMS = 10;

export function loadHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is HistoryEntry =>
          Boolean(item && typeof item === "object" && item.id && Array.isArray(item.segments))
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function persistHistory(entries: HistoryEntry[]): HistoryEntry[] {
  const capped = entries.slice(0, MAX_HISTORY_ITEMS);
  if (typeof window === "undefined") return capped;

  let attempt = [...capped];
  while (attempt.length > 0) {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(attempt));
      return attempt;
    } catch {
      // If quota exceeded, drop oldest item and retry
      attempt = attempt.slice(0, attempt.length - 1);
    }
  }

  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function saveHistoryEntry(entry: HistoryEntry): HistoryEntry[] {
  const current = loadHistory();
  const filtered = current.filter((item) => item.id !== entry.id);
  const next = [entry, ...filtered].slice(0, MAX_HISTORY_ITEMS);
  return persistHistory(next);
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const current = loadHistory();
  const next = current.filter((item) => item.id !== id);
  return persistHistory(next);
}

export function clearHistory(): HistoryEntry[] {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
