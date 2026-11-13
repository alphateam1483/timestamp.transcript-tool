export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
export const ACCEPTED_EXTENSIONS = [".mp4", ".mp3", ".wav", ".m4a", ".ogg", ".webm"];
export const ACCEPTED_MIME_TYPES = [
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v"
];

export function validateAudioFile(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is too large (${sizeInMb} MB). Maximum allowed size is 100 MB.`
    };
  }

  const extension = "." + file.name.split(".").pop()?.toLowerCase();
  const hasValidExtension = ACCEPTED_EXTENSIONS.includes(extension);
  const hasValidMime = ACCEPTED_MIME_TYPES.includes(file.type);

  if (!hasValidExtension && !hasValidMime) {
    return {
      valid: false,
      error: `Unsupported file format. Please upload an MP4, MP3, WAV, or M4A file.`
    };
  }

  return { valid: true };
}

/**
 * Extracts and decodes audio from file in the browser,
 * downsampling to 16,000 Hz, 1-channel (mono) Float32Array as required by Whisper.
 */
export async function extractAudio16kHzMono(
  file: File,
  onProgress?: (msg: string) => void
): Promise<{ audioData: Float32Array; duration: number }> {
  onProgress?.("Reading file into memory...");
  const arrayBuffer = await file.arrayBuffer();

  onProgress?.("Decoding audio tracks...");
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  const tempContext = new AudioContextClass();
  let decodedBuffer: AudioBuffer;

  try {
    decodedBuffer = await tempContext.decodeAudioData(arrayBuffer);
  } finally {
    if (tempContext.state !== "closed") {
      await tempContext.close();
    }
  }

  const duration = decodedBuffer.duration;
  const targetSampleRate = 16000;
  const targetLength = Math.max(1, Math.round(duration * targetSampleRate));

  onProgress?.("Resampling to 16 kHz mono...");

  // Render to 1-channel 16 kHz using OfflineAudioContext for high quality resample
  const offlineCtx = new OfflineAudioContext(1, targetLength, targetSampleRate);
  const source = offlineCtx.createBufferSource();
  source.buffer = decodedBuffer;
  source.connect(offlineCtx.destination);
  source.start(0);

  const renderedBuffer = await offlineCtx.startRendering();
  const channelData = renderedBuffer.getChannelData(0);

  return {
    audioData: channelData,
    duration
  };
}

