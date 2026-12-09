"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileAudio,
  FileVideo,
  Info,
  Languages,
  Link2,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { Button, Card, Chip, Waveform } from "@/components/ui";
import { YouTubeIcon } from "@/components/YouTubeIcon";
import { validateAudioFile } from "@/lib/audio";
import { ALL_WHISPER_LANGUAGES, isLowAccuracyLanguage } from "@/lib/languages";
import { SCRIPT_OPTIONS, ScriptTarget } from "@/lib/scriptAdapter";
import {
  extractYouTubeVideoId,
  fetchYouTubeOEmbed,
  getYouTubeThumbnailUrl,
  YouTubeVideoMeta,
} from "@/lib/youtubePreview";
import { ModelQuality } from "@/types";

export interface HeroErrorState {
  code: "INVALID_URL" | "NO_CAPTIONS" | "FILE_ERROR" | "MODEL_ERROR" | "NETWORK_ERROR";
  message: string;
}

interface HeroInputProps {
  selectedLanguage: string;
  onLanguageChange: (language: string) => void;
  quality: ModelQuality;
  onQualityChange: (quality: ModelQuality) => void;
  scriptTarget: ScriptTarget;
  onScriptTargetChange: (script: ScriptTarget) => void;
  onSubmitYouTube: (url: string, meta: YouTubeVideoMeta) => Promise<void>;
  onSubmitFile: (file: File) => void;
  isLoading: boolean;
  externalError?: HeroErrorState | null;
  onClearExternalError?: () => void;
}

export function HeroInput({
  selectedLanguage,
  onLanguageChange,
  quality,
  onQualityChange,
  scriptTarget,
  onScriptTargetChange,
  onSubmitYouTube,
  onSubmitFile,
  isLoading,
  externalError,
  onClearExternalError,
}: HeroInputProps) {
  const [inputText, setInputText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState<HeroErrorState | null>(null);
  const [oembedById, setOembedById] = useState<
    Record<string, { title?: string; authorName?: string; done: boolean }>
  >({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const detectedVideoId = extractYouTubeVideoId(inputText);
  const activeError = localError || externalError || null;

  const ytPreview: YouTubeVideoMeta | null = detectedVideoId
    ? {
        videoId: detectedVideoId,
        url: inputText.trim(),
        thumbnailUrl: getYouTubeThumbnailUrl(detectedVideoId),
        title: oembedById[detectedVideoId]?.title,
        authorName: oembedById[detectedVideoId]?.authorName,
      }
    : null;
  const isLoadingMeta = Boolean(
    detectedVideoId && !oembedById[detectedVideoId]?.done
  );

  // Fetch YouTube title + author preview when a new valid videoId is detected
  useEffect(() => {
    if (!detectedVideoId || oembedById[detectedVideoId]?.done) {
      return;
    }

    const controller = new AbortController();

    fetchYouTubeOEmbed(detectedVideoId, controller.signal)
      .then((info) => {
        setOembedById((prev) => ({
          ...prev,
          [detectedVideoId]: {
            title: info.title,
            authorName: info.authorName,
            done: true,
          },
        }));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setOembedById((prev) => ({
            ...prev,
            [detectedVideoId]: { done: true },
          }));
        }
      });

    return () => controller.abort();
  }, [detectedVideoId, oembedById]);

  const handleLanguageSelect = (newLang: string) => {
    onLanguageChange(newLang);
    if (newLang !== "en" && newLang !== "auto") {
      onQualityChange("accurate");
    }
    if (newLang === "hinglish" && scriptTarget === "native") {
      onScriptTargetChange("roman");
    }
  };

  const acceptFile = (file: File) => {
    setLocalError(null);
    onClearExternalError?.();
    const validation = validateAudioFile(file);
    if (!validation.valid) {
      setSelectedFile(null);
      setLocalError({
        code: "FILE_ERROR",
        message: validation.error || "Unsupported or oversized file.",
      });
      return;
    }
    setInputText("");
    setSelectedFile(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isLoading) return;
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      const nextTarget = e.relatedTarget as Node | null;
      if (!e.currentTarget.contains(nextTarget)) {
        setDragActive(false);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (isLoading) return;
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      acceptFile(droppedFile);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      acceptFile(file);
    }
    e.target.value = "";
  };

  const handleUrlTextChange = (val: string) => {
    setInputText(val);
    if (val.trim()) {
      setSelectedFile(null);
    }
    setLocalError(null);
    onClearExternalError?.();
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading) return;

    setLocalError(null);
    onClearExternalError?.();

    if (selectedFile) {
      onSubmitFile(selectedFile);
      return;
    }

    const clean = inputText.trim();
    if (!clean) {
      setLocalError({
        code: "INVALID_URL",
        message: "Paste a YouTube URL or drop an audio/video file to begin.",
      });
      urlInputRef.current?.focus();
      return;
    }

    const videoId = extractYouTubeVideoId(clean);
    if (!videoId) {
      setLocalError({
        code: "INVALID_URL",
        message:
          "That doesn't look like a valid YouTube link. Try youtube.com/watch?v=..., youtu.be/..., or drop a local audio/video file.",
      });
      return;
    }

    const meta: YouTubeVideoMeta = ytPreview || {
      videoId,
      url: clean,
      thumbnailUrl: getYouTubeThumbnailUrl(videoId),
    };
    await onSubmitYouTube(clean, meta);
  };

  const handleSwitchToLocalFile = () => {
    setLocalError(null);
    onClearExternalError?.();
    setInputText("");
    fileInputRef.current?.click();
  };

  const formatFileSize = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  const isVideoFile =
    selectedFile &&
    (selectedFile.type.startsWith("video/") ||
      /\.(mp4|webm|mov|m4v)$/i.test(selectedFile.name));
  const isHinglish = selectedLanguage === "hinglish";
  const isLowAccuracy = isLowAccuracyLanguage(selectedLanguage);

  const canSubmit = Boolean(selectedFile || inputText.trim());

  return (
    <section className="relative w-full flex-1 flex flex-col items-center justify-center py-8 sm:py-12 px-3 sm:px-6 overflow-hidden">
      {/* Subtle studio console grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 studio-grid-bg opacity-45"
      />

      <div className="relative z-10 w-full max-w-3xl mx-auto space-y-6">
        {/* Hero Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-surface border border-line text-xs text-ink-muted">
            <Waveform active bars={7} className="h-3" />
            <span className="font-mono-tabular uppercase tracking-wider text-[11px]">
              Studio Console · Whisper Web AI
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.08]">
            Precision transcripts,
            <span className="block text-ink-muted font-semibold mt-1">
              synced to every second<span className="text-accent">.</span>
            </span>
          </h1>

          <p className="text-sm sm:text-base text-ink-muted max-w-xl mx-auto leading-relaxed">
            Paste a YouTube link or drop any audio or video file. Search, edit, switch scripts, and export clean timestamped chapters.
          </p>
        </div>

        {/* Unified Studio Console Input Card */}
        <Card
          padding="none"
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`relative overflow-hidden transition-[border-color,box-shadow,background-color] duration-200 shadow-2xl ${
            dragActive
              ? "border-accent ring-4 ring-accent/25 bg-accent-soft/30"
              : "border-line-strong bg-surface"
          }`}
        >
          {/* Thin animated top waveform line */}
          <Waveform active={dragActive || isLoading} variant="line" />

          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp4,.mp3,.wav,.m4a,.ogg,.webm,audio/*,video/mp4,video/webm,video/quicktime"
              disabled={isLoading}
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Choose audio or video file"
            />

            {/* Main unified input + file trigger */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-ink-subtle">
                    {detectedVideoId ? (
                      <YouTubeIcon className="w-5 h-5 text-accent" />
                    ) : (
                      <Link2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>
                  <input
                    ref={urlInputRef}
                    type="text"
                    value={inputText}
                    disabled={isLoading}
                    onChange={(e) => handleUrlTextChange(e.target.value)}
                    placeholder="Paste YouTube URL or drop MP4, MP3, WAV, M4A here..."
                    aria-label="YouTube URL or dropzone"
                    className="w-full h-12 pl-10 pr-10 rounded-xl bg-elevated border border-line hover:border-line-strong focus:border-accent text-ink placeholder:text-ink-subtle text-sm sm:text-base transition-colors focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
                  />
                  {inputText && !isLoading && (
                    <button
                      type="button"
                      onClick={() => handleUrlTextChange("")}
                      aria-label="Clear URL input"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  disabled={isLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Browse File</span>
                </Button>
              </div>

              {/* Dropzone hint strip when idle */}
              {!ytPreview && !selectedFile && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full py-4 px-4 rounded-xl border border-dashed text-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    dragActive
                      ? "border-accent bg-accent-soft text-ink"
                      : "border-line hover:border-line-strong bg-canvas/50 hover:bg-elevated/60 text-ink-muted"
                  }`}
                >
                  <p className="text-xs sm:text-sm font-medium text-ink">
                    {dragActive
                      ? "Release to load media file into the console"
                      : "Drag & drop an audio or video file anywhere on this console"}
                  </p>
                  <p className="text-[11px] font-mono-tabular text-ink-subtle mt-1">
                    MP4 · MP3 · WAV · M4A · OGG · WEBM — up to 100 MB (runs locally)
                  </p>
                </button>
              )}

              {/* Live YouTube Thumbnail & Title Preview Chip */}
              {ytPreview && (
                <div className="animate-studio-fade flex items-center gap-3 p-2.5 rounded-xl bg-elevated border border-line-strong">
                  <div className="relative w-24 h-14 rounded-lg overflow-hidden bg-canvas border border-line shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ytPreview.thumbnailUrl}
                      alt={ytPreview.title || `YouTube thumbnail ${ytPreview.videoId}`}
                      width={120}
                      height={68}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[10px] font-mono-tabular text-white">
                      YT
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Chip tone="accent" mono>
                        {ytPreview.videoId}
                      </Chip>
                      {isLoadingMeta && (
                        <span className="text-[11px] text-ink-muted inline-flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Fetching title…
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-ink truncate mt-1">
                      {ytPreview.title || "YouTube Video Ready"}
                    </p>
                    {ytPreview.authorName && (
                      <p className="text-xs text-ink-muted truncate">
                        {ytPreview.authorName}
                      </p>
                    )}
                  </div>
                  {!isLoading && (
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      onClick={() => handleUrlTextChange("")}
                      aria-label="Remove YouTube link"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              )}

              {/* Selected Local File Preview Chip */}
              {selectedFile && (
                <div className="animate-studio-fade flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-elevated border border-line-strong">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-accent-soft border border-accent/30 flex items-center justify-center text-accent shrink-0">
                      {isVideoFile ? (
                        <FileVideo className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <FileAudio className="w-5 h-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate">
                        {selectedFile.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1 text-ok font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Ready for in-browser Whisper
                        </span>
                        <span className="font-mono-tabular">
                          {formatFileSize(selectedFile.size)}
                        </span>
                      </div>
                    </div>
                  </div>
                  {!isLoading && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedFile(null)}
                      aria-label="Remove selected file"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Language, Script & Model Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-line">
              {/* Spoken Language */}
              <div>
                <label
                  htmlFor="hero-language-select"
                  className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  <Languages className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>Language</span>
                </label>
                <select
                  id="hero-language-select"
                  value={selectedLanguage}
                  disabled={isLoading}
                  onChange={(e) => handleLanguageSelect(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-elevated border border-line hover:border-line-strong focus:border-accent text-sm text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
                >
                  {ALL_WHISPER_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code} className="bg-surface text-ink">
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Script Selector */}
              <div>
                <label
                  htmlFor="hero-script-select"
                  className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-ink-muted mb-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>Script Display</span>
                </label>
                <select
                  id="hero-script-select"
                  value={scriptTarget}
                  disabled={isLoading}
                  onChange={(e) => onScriptTargetChange(e.target.value as ScriptTarget)}
                  className="w-full h-10 px-3 rounded-xl bg-elevated border border-line hover:border-line-strong focus:border-accent text-sm text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
                >
                  {SCRIPT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-surface text-ink">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* AI Model Quality */}
              <div>
                <span className="flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-wider text-ink-muted mb-1.5">
                  <Zap className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>Local AI Model</span>
                </span>
                <div className="grid grid-cols-2 gap-1.5 h-10 p-1 rounded-xl bg-elevated border border-line">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onQualityChange("fast")}
                    className={`rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      quality === "fast"
                        ? "bg-accent text-accent-ink font-semibold"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Fast · Base
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onQualityChange("accurate")}
                    className={`rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      quality === "accurate"
                        ? "bg-accent text-accent-ink font-semibold"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Accurate
                  </button>
                </div>
              </div>
            </div>

            {/* Language Accuracy / Hinglish Hints */}
            {selectedFile && isHinglish && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-accent-soft border border-accent/25 text-xs text-ink">
                <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Hinglish mixes Hindi and English. You can edit any line inline or toggle Native ↔ Roman after transcription.
                </span>
              </div>
            )}

            {selectedFile && isLowAccuracy && !isHinglish && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-accent-soft border border-accent/25 text-xs text-ink">
                <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Whisper accuracy for this language can vary. Double-click any line in the workspace to make quick edits.
                </span>
              </div>
            )}

            {/* Error States */}
            {activeError && (
              <div
                role="alert"
                className="animate-studio-fade p-3.5 rounded-xl bg-err-soft border border-err/30 text-sm text-ink space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-err shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs sm:text-sm font-medium leading-snug flex-1">
                    {activeError.message}
                  </p>
                </div>
                {activeError.code === "NO_CAPTIONS" && (
                  <div className="pl-6">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleSwitchToLocalFile}
                    >
                      <span>Transcribe a downloaded file locally</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Primary Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <ShieldCheck className="w-4 h-4 text-ok shrink-0" aria-hidden="true" />
                <span>Local media never leaves your browser</span>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={isLoading}
                disabled={!canSubmit || isLoading}
                className="w-full sm:w-auto min-w-48"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>
                  {selectedFile
                    ? "Transcribe Local File"
                    : detectedVideoId
                      ? "Load YouTube Transcript"
                      : "Start Transcript"}
                </span>
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </section>
  );
}
