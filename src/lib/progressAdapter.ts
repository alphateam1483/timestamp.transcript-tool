import { ProgressState } from "@/types";

export type ProcessingStageKey = "downloading" | "loading" | "transcribing";

export interface AdaptedProgressInfo {
  stageKey: ProcessingStageKey;
  stageLabel: string;
  subtitle: string;
  percent: number;
  chunkCurrent: number | null;
  chunkTotal: number | null;
}

export function adaptProgressState(progressState: ProgressState): AdaptedProgressInfo {
  const detail = progressState.detail || "";
  const percent = Math.max(0, Math.min(100, Math.round(progressState.progress || 0)));

  const chunkMatch = detail.match(/chunk\s+(\d+)\s+of\s+(\d+)/i);
  const chunkCurrent = chunkMatch ? Number(chunkMatch[1]) : null;
  const chunkTotal = chunkMatch ? Number(chunkMatch[2]) : null;

  if (progressState.status === "transcribing") {
    const stageLabel =
      chunkCurrent && chunkTotal
        ? `Transcribing chunk ${chunkCurrent}/${chunkTotal}`
        : "Transcribing audio";
    return {
      stageKey: "transcribing",
      stageLabel,
      subtitle:
        chunkCurrent && chunkTotal
          ? `Processing audio segment ${chunkCurrent} of ${chunkTotal}…`
          : "Converting speech to timestamped text…",
      percent,
      chunkCurrent,
      chunkTotal,
    };
  }

  if (progressState.status === "loading-model") {
    const isDownloading = /downloading/i.test(detail);
    if (isDownloading) {
      return {
        stageKey: "downloading",
        stageLabel: "Downloading model",
        subtitle: "Preparing Whisper speech model in your browser…",
        percent,
        chunkCurrent: null,
        chunkTotal: null,
      };
    }

    return {
      stageKey: "loading",
      stageLabel: "Loading",
      subtitle: "Initializing speech pipeline…",
      percent,
      chunkCurrent: null,
      chunkTotal: null,
    };
  }

  return {
    stageKey: "loading",
    stageLabel: "Loading",
    subtitle: detail || "Decoding audio track…",
    percent,
    chunkCurrent: null,
    chunkTotal: null,
  };
}
