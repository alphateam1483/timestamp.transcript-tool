import { pipeline, env, AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";

// Configure transformers.js environment for browser worker
env.allowLocalModels = false;
env.useBrowserCache = true;

// Pipeline instance cache
let transcriberInstance: AutomaticSpeechRecognitionPipeline | null = null;
let currentModelName: string | null = null;

// Audio constants
const SAMPLE_RATE = 16000;
const CHUNK_DURATION_SEC = 30;
const OVERLAP_SEC = 3;
const STEP_SEC = CHUNK_DURATION_SEC - OVERLAP_SEC; // 27 seconds
const CHUNK_SAMPLES = CHUNK_DURATION_SEC * SAMPLE_RATE;
const STEP_SAMPLES = STEP_SEC * SAMPLE_RATE;

interface ModelProgressEvent {
  status: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

interface WhisperChunk {
  text: string;
  timestamp: [number | null, number | null];
}

interface PipelineOutput {
  text: string;
  chunks?: WhisperChunk[];
}

async function getTranscriber(modelQuality: "fast" | "accurate"): Promise<AutomaticSpeechRecognitionPipeline> {
  const modelId =
    modelQuality === "fast"
      ? "onnx-community/whisper-base"
      : "onnx-community/whisper-small";

  if (transcriberInstance && currentModelName === modelId) {
    return transcriberInstance;
  }

  // Check if WebGPU is available in Worker context
  let hasWebGPU = false;
  try {
    const nav = typeof navigator !== "undefined" ? (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }) : undefined;
    if (nav?.gpu) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        hasWebGPU = true;
      }
    }
  } catch {
    hasWebGPU = false;
  }

  const preferredDevice = hasWebGPU ? "webgpu" : "wasm";

  self.postMessage({
    type: "status",
    status: "loading-model",
    progress: 5,
    detail: `Loading Whisper (${modelQuality === "fast" ? "Base" : "Small"} model) on ${preferredDevice === "webgpu" ? "WebGPU" : "WASM"
      }...`,
    note: "First run downloads the AI model and may take a minute."
  });

  const fileProgressMap = new Map<string, number>();
  let maxOverallDownloadPct = 0;
  let lastProgressEmitAt = 0;

  const progressCallback = (info: ModelProgressEvent) => {
    if (info.status === "progress" && typeof info.progress === "number") {
      const fileKey = info.file || "model";
      const filePct = Math.max(0, Math.min(100, info.progress));
      const prevFilePct = fileProgressMap.get(fileKey) ?? 0;
      fileProgressMap.set(fileKey, Math.max(prevFilePct, filePct));

      const now = Date.now();
      if (filePct < 100 && now - lastProgressEmitAt < 150) {
        return;
      }

      // Weight heavy .onnx model files higher than small .json config files
      let weightedSum = 0;
      let totalWeight = 0;
      for (const [name, pct] of fileProgressMap.entries()) {
        const w = name.endsWith(".onnx") ? 10 : 1;
        weightedSum += pct * w;
        totalWeight += w;
      }

      const avgPct = totalWeight > 0 ? weightedSum / totalWeight : filePct;
      // Keep monotonic and cap at 95% during file download until pipeline finishes loading
      const scaledPct = Math.min(95, Math.max(5, Math.round(avgPct * 0.95)));
      if (scaledPct < maxOverallDownloadPct) {
        return;
      }
      if (scaledPct === maxOverallDownloadPct && filePct < 100) {
        return;
      }
      maxOverallDownloadPct = scaledPct;
      lastProgressEmitAt = now;

      self.postMessage({
        type: "status",
        status: "loading-model",
        progress: maxOverallDownloadPct,
        detail: "Downloading AI model...",
        note: "First run downloads the AI model and may take a minute."
      });
    }
  };

  try {
    if (hasWebGPU) {
      try {
        transcriberInstance = (await pipeline(
          "automatic-speech-recognition",
          modelId,
          {
            device: "webgpu",
            dtype: {
              encoder_model: "fp32",
              decoder_model_merged: "q4"
            },
            progress_callback: progressCallback
          }
        )) as unknown as AutomaticSpeechRecognitionPipeline;
      } catch (gpuError) {
        console.warn("WebGPU initialization failed, falling back to WASM:", gpuError);
        hasWebGPU = false;
      }
    }

    if (!transcriberInstance || !hasWebGPU) {
      self.postMessage({
        type: "status",
        status: "loading-model",
        progress: 50,
        detail: "Initializing WASM speech pipeline...",
        note: "First run downloads the AI model and may take a minute."
      });

      transcriberInstance = (await pipeline(
        "automatic-speech-recognition",
        modelId,
        {
          device: "wasm",
          dtype: "q8",
          progress_callback: progressCallback
        }
      )) as unknown as AutomaticSpeechRecognitionPipeline;
    }

    currentModelName = modelId;
    return transcriberInstance;
  } catch (err: unknown) {
    const errorObj = err as Error;
    console.error("Failed to initialize pipeline:", errorObj);
    throw new Error(
      `Could not load Whisper model: ${errorObj?.message || String(err)}. Check your internet connection.`
    );
  }
}

self.addEventListener("message", async (event: MessageEvent) => {
  const { type, audioData, duration, language, quality } = event.data;

  if (type !== "transcribe") return;

  try {
    const transcriber = await getTranscriber(quality || "fast");

    const totalSamples = audioData.length;
    const totalDuration = duration || totalSamples / SAMPLE_RATE;

    const totalChunks = Math.max(
      1,
      Math.ceil((totalSamples - OVERLAP_SEC * SAMPLE_RATE) / STEP_SAMPLES)
    );

    const segments: Array<{
      id: number;
      start: number;
      end: number;
      text: string;
    }> = [];

    let segmentCounter = 0;
    let lastValidEndTime = 0;

    for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
      const startSample = chunkIdx * STEP_SAMPLES;
      if (startSample >= totalSamples) break;

      const endSample = Math.min(startSample + CHUNK_SAMPLES, totalSamples);
      const chunkAudio = audioData.slice(startSample, endSample);

      const chunkStartSec = startSample / SAMPLE_RATE;
      const chunkDurationSec = chunkAudio.length / SAMPLE_RATE;

      const progressPercent = Math.min(
        99,
        Math.round(((chunkIdx + 1) / totalChunks) * 100)
      );

      self.postMessage({
        type: "status",
        status: "transcribing",
        progress: progressPercent,
        detail: `Transcribing chunk ${chunkIdx + 1} of ${totalChunks} (${progressPercent}%)...`,
        chunkIndex: chunkIdx + 1,
        totalChunks
      });

      // Prepare pipeline options
      const options: Record<string, unknown> = {
        return_timestamps: true,
        chunk_length_s: 30,
        stride_length_s: 3
      };

      // Set language if specified (unless auto-detect)
      // For Hinglish, run Whisper in Hindi
      if (language === "hinglish" || language === "hi") {
        options.language = "hindi";
      } else if (language && language !== "auto") {
        options.language = language;
      }

      const output = (await transcriber(chunkAudio, options)) as unknown as PipelineOutput;

      // Parse output timestamps
      if (Array.isArray(output?.chunks) && output.chunks.length > 0) {
        for (const ch of output.chunks) {
          const rawText = (ch.text || "").trim();
          if (!rawText) continue;

          let segStart = chunkStartSec + (ch.timestamp?.[0] ?? 0);
          const segEnd =
            ch.timestamp?.[1] !== null && ch.timestamp?.[1] !== undefined
              ? chunkStartSec + ch.timestamp[1]
              : segStart + 3;

          // Prevent time-drift overlap with previous chunk
          if (segStart < lastValidEndTime && segEnd > lastValidEndTime) {
            segStart = lastValidEndTime;
          } else if (segEnd <= lastValidEndTime && segments.length > 0) {
            continue;
          }

          lastValidEndTime = Math.max(lastValidEndTime, segEnd);

          const newSegment = {
            id: ++segmentCounter,
            start: Math.round(segStart * 10) / 10,
            end: Math.round(segEnd * 10) / 10,
            text: rawText
          };

          segments.push(newSegment);

          // Stream partial result back
          self.postMessage({
            type: "partial",
            segment: newSegment
          });
        }
      } else {
        const fullText = (output?.text || "").trim();
        if (fullText) {
          const newSegment = {
            id: ++segmentCounter,
            start: Math.round(chunkStartSec * 10) / 10,
            end: Math.round((chunkStartSec + chunkDurationSec) * 10) / 10,
            text: fullText
          };
          segments.push(newSegment);

          self.postMessage({
            type: "partial",
            segment: newSegment
          });
        }
      }
    }

    self.postMessage({
      type: "complete",
      segments,
      totalDuration
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error("Worker transcription error:", err);
    self.postMessage({
      type: "error",
      error: err?.message || "An unexpected error occurred during transcription."
    });
  }
});
