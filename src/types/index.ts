export interface TranscriptSegment {
  id: string | number;
  start: number; // in seconds
  end: number;   // in seconds
  text: string;
  originalHindiText?: string; // stored when Hindi is transcribed so user can toggle script
}

export type ModelQuality = "fast" | "accurate";

export interface LanguageOption {
  code: string;
  name: string;
  lowAccuracy?: boolean;
}

export interface YouTubeLanguageTrack {
  code: string;
  name: string;
}

export interface ProgressState {
  status: "idle" | "loading-model" | "extracting-audio" | "transcribing" | "completed" | "error";
  progress: number; // 0 - 100
  detail: string;
  note?: string;
}

