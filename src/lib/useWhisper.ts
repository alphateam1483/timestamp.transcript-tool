import { useState, useRef, useCallback } from "react";
import { TranscriptSegment, ModelQuality, ProgressState } from "@/types";
import { extractAudio16kHzMono } from "@/lib/audio";
import { devanagariToCasualHinglish } from "@/lib/transliterate";

export function useWhisper() {
  const [progressState, setProgressState] = useState<ProgressState>({
    status: "idle",
    progress: 0,
    detail: ""
  });
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [totalDuration, setTotalDuration] = useState<number>(0);
  const workerRef = useRef<Worker | null>(null);

  const initWorker = useCallback(() => {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL("../workers/whisper.worker.ts", import.meta.url),
        { type: "module" }
      );
    }
    return workerRef.current;
  }, []);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  const transcribeFile = useCallback(
    async (file: File, language: string, quality: ModelQuality) => {
      setSegments([]);
      setProgressState({
        status: "extracting-audio",
        progress: 10,
        detail: "Extracting audio from file..."
      });

      try {
        // 1. Extract 16 kHz mono Float32Array in browser
        const { audioData, duration } = await extractAudio16kHzMono(
          file,
          (msg) => {
            setProgressState((prev) => ({
              ...prev,
              detail: msg
            }));
          }
        );

        setTotalDuration(duration);

        // 2. Start Web Worker
        const worker = initWorker();

        return new Promise<TranscriptSegment[]>((resolve, reject) => {
          const accumulatedSegments: TranscriptSegment[] = [];

          worker.onmessage = (event: MessageEvent) => {
            const data = event.data;

            if (data.type === "status") {
              const nextProgress = Math.max(0, Math.min(100, Math.round(data.progress ?? 0)));
              setProgressState((prev) => {
                // Keep loading-model progress monotonically non-decreasing
                const clampedProgress =
                  data.status === "loading-model" && prev.status === "loading-model"
                    ? Math.max(prev.progress, nextProgress)
                    : nextProgress;

                if (
                  prev.status === data.status &&
                  prev.progress === clampedProgress &&
                  prev.detail === data.detail
                ) {
                  return prev;
                }
                return {
                  status: data.status,
                  progress: clampedProgress,
                  detail: data.detail,
                  note: data.note
                };
              });
            } else if (data.type === "partial") {
              let segText = data.segment.text;
              const originalHindi = segText;

              if (language === "hinglish") {
                segText = devanagariToCasualHinglish(segText);
              }

              const newSeg: TranscriptSegment = {
                id: data.segment.id,
                start: data.segment.start,
                end: data.segment.end,
                text: segText,
                originalHindiText: originalHindi
              };

              accumulatedSegments.push(newSeg);
              setSegments([...accumulatedSegments]);
            } else if (data.type === "complete") {
              const finalSegments = (data.segments || []).map(
                (seg: { id: number; start: number; end: number; text: string }) => {
                  let text = seg.text;
                  const originalHindi = text;
                  if (language === "hinglish") {
                    text = devanagariToCasualHinglish(text);
                  }
                  return {
                    id: seg.id,
                    start: seg.start,
                    end: seg.end,
                    text,
                    originalHindiText: originalHindi
                  };
                }
              );

              setSegments(finalSegments);
              setProgressState({
                status: "completed",
                progress: 100,
                detail: "Transcription finished!"
              });
              resolve(finalSegments);
            } else if (data.type === "error") {
              setProgressState({
                status: "error",
                progress: 0,
                detail: data.error
              });
              reject(new Error(data.error));
            }
          };

          worker.onerror = (err) => {
            console.error("Worker error:", err);
            setProgressState({
              status: "error",
              progress: 0,
              detail: "Web Worker error occurred during transcription."
            });
            reject(new Error("Worker failure."));
          };

          // Send data to worker
          worker.postMessage({
            type: "transcribe",
            audioData,
            duration,
            language,
            quality
          });
        });
      } catch (err: unknown) {
        const errorObj = err as Error;
        setProgressState({
          status: "error",
          progress: 0,
          detail: errorObj?.message || "Failed to process audio file."
        });
        throw err;
      }
    },
    [initWorker]
  );

  return {
    progressState,
    segments,
    setSegments,
    totalDuration,
    setTotalDuration,
    transcribeFile,
    terminateWorker
  };
}

