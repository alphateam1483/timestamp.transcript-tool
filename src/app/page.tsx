"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { HeroErrorState, HeroInput } from "@/components/HeroInput";
import { ProcessingPanel } from "@/components/ProcessingPanel";
import { TranscriptWorkspace } from "@/components/TranscriptWorkspace";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import { ShortcutsModal } from "@/components/ShortcutsModal";
import { ToastItem, ToastStack } from "@/components/ui";
import { HistoryEntry } from "@/lib/historyStorage";
import { ScriptTarget } from "@/lib/scriptAdapter";
import { useTranscriptHistory } from "@/lib/useHistory";
import { useWhisper } from "@/lib/useWhisper";
import { extractYouTubeVideoId, YouTubeVideoMeta } from "@/lib/youtubePreview";
import { ModelQuality, TranscriptSegment, YouTubeLanguageTrack } from "@/types";

export default function Home() {
  // User preferences
  const [selectedLanguage, setSelectedLanguage] = useState<string>("auto");
  const [quality, setQuality] = useState<ModelQuality>("fast");
  const [scriptTarget, setScriptTarget] = useState<ScriptTarget>("native");

  // Active transcript session
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [resultsSource, setResultsSource] = useState<"upload" | "youtube" | null>(
    null
  );
  const [sourceTitle, setSourceTitle] = useState<string>("");
  const [transcriptResult, setTranscriptResult] = useState<
    TranscriptSegment[] | null
  >(null);

  // YouTube state
  const [isYouTubeLoading, setIsYouTubeLoading] = useState(false);
  const [youtubeLanguages, setYoutubeLanguages] = useState<
    YouTubeLanguageTrack[]
  >([]);
  const [selectedYoutubeLang, setSelectedYoutubeLang] = useState<string>("default");
  const [currentYouTubeUrl, setCurrentYouTubeUrl] = useState<string>("");
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);

  // Local media preview URL
  const [mediaObjectUrl, setMediaObjectUrl] = useState<string | null>(null);
  const [isVideoFile, setIsVideoFile] = useState<boolean>(false);
  const mediaObjectUrlRef = useRef<string | null>(null);

  // Errors, modals, drawers, toasts
  const [heroError, setHeroError] = useState<HeroErrorState | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const { entries: historyEntries, saveEntry, deleteEntry, clearAll } =
    useTranscriptHistory();

  const {
    progressState,
    segments: liveSegments,
    totalDuration,
    setTotalDuration,
    transcribeFile,
    terminateWorker,
  } = useWhisper();

  const isWhisperProcessing =
    progressState.status === "loading-model" ||
    progressState.status === "extracting-audio" ||
    progressState.status === "transcribing";

  const revokeMediaUrl = useCallback(() => {
    if (mediaObjectUrlRef.current) {
      URL.revokeObjectURL(mediaObjectUrlRef.current);
      mediaObjectUrlRef.current = null;
    }
    setMediaObjectUrl(null);
  }, []);

  useEffect(() => {
    return () => {
      if (mediaObjectUrlRef.current) {
        URL.revokeObjectURL(mediaObjectUrlRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (opts: {
      message: string;
      tone?: "ok" | "err" | "info";
      actionLabel?: string;
      onAction?: () => void;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, ...opts }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  // Global '?' shortcut to open shortcuts modal
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (!isTyping && e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, []);

  const handleYouTubeSubmit = async (url: string, meta: YouTubeVideoMeta) => {
    setHeroError(null);
    setIsYouTubeLoading(true);
    revokeMediaUrl();

    try {
      const res = await fetch(
        `/api/youtube-transcript?url=${encodeURIComponent(url)}`
      );
      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.error === "NO_CAPTIONS") {
          setHeroError({
            code: "NO_CAPTIONS",
            message:
              data.message ||
              "This YouTube video has no captions available. You can transcribe a downloaded audio or video file locally instead.",
          });
        } else if (data.error === "INVALID_URL") {
          setHeroError({
            code: "INVALID_URL",
            message:
              data.message || "Please provide a valid YouTube video URL.",
          });
        } else {
          setHeroError({
            code: "NETWORK_ERROR",
            message:
              data.message ||
              "Could not retrieve YouTube captions. Check the link and try again.",
          });
        }
        return;
      }

      const segs: TranscriptSegment[] = data.segments || [];
      const duration = segs.length > 0 ? segs[segs.length - 1].end : 0;
      const title = meta.title || `YouTube · ${meta.videoId}`;
      const newSessionId = `yt-${meta.videoId}-${Date.now()}`;

      setSessionId(newSessionId);
      setResultsSource("youtube");
      setSourceTitle(title);
      setTranscriptResult(segs);
      setYoutubeLanguages(data.languages || []);
      setSelectedYoutubeLang(data.selectedLanguage || "default");
      setCurrentYouTubeUrl(url);
      setYoutubeVideoId(data.videoId || meta.videoId);
      setIsVideoFile(false);
      setTotalDuration(duration);

      saveEntry({
        id: newSessionId,
        title,
        date: new Date().toISOString(),
        duration,
        sourceType: "youtube",
        youtubeUrl: url,
        youtubeVideoId: data.videoId || meta.videoId,
        youtubeLanguages: data.languages || [],
        selectedYoutubeLang: data.selectedLanguage || "default",
        originalLanguageSetting: selectedLanguage,
        segments: segs,
      });

      notify({
        message: `Loaded ${segs.length} transcript lines`,
        tone: "ok",
      });
    } catch {
      setHeroError({
        code: "NETWORK_ERROR",
        message: "Network error connecting to the YouTube transcript service.",
      });
    } finally {
      setIsYouTubeLoading(false);
    }
  };

  const handleFileSubmit = async (file: File) => {
    setHeroError(null);
    revokeMediaUrl();

    const objUrl = URL.createObjectURL(file);
    mediaObjectUrlRef.current = objUrl;
    const isVid =
      file.type.startsWith("video/") ||
      /\.(mp4|webm|mov|m4v)$/i.test(file.name);

    setMediaObjectUrl(objUrl);
    setIsVideoFile(isVid);
    setResultsSource("upload");
    setSourceTitle(file.name);
    setYoutubeVideoId(null);
    setCurrentYouTubeUrl("");
    setYoutubeLanguages([]);
    setTranscriptResult(null);

    const newSessionId = `file-${Date.now()}`;
    setSessionId(newSessionId);

    try {
      const res = await transcribeFile(file, selectedLanguage, quality);
      setTranscriptResult(res);
      const duration =
        res.length > 0 ? res[res.length - 1].end : totalDuration || 0;

      saveEntry({
        id: newSessionId,
        title: file.name,
        date: new Date().toISOString(),
        duration,
        sourceType: "upload",
        originalLanguageSetting: selectedLanguage,
        segments: res,
      });

      notify({
        message: `Transcription complete (${res.length} lines)`,
        tone: "ok",
      });
    } catch (err: unknown) {
      const errorObj = err as Error;
      revokeMediaUrl();
      setResultsSource(null);
      setSessionId(null);
      setHeroError({
        code: "MODEL_ERROR",
        message:
          errorObj?.message ||
          "Model failed to load or audio could not be decoded. Please retry or check your connection.",
      });
      notify({ message: "Transcription failed", tone: "err" });
    }
  };

  const handleYouTubeLangChange = async (langCode: string) => {
    if (!currentYouTubeUrl) return;
    setIsYouTubeLoading(true);
    try {
      const res = await fetch(
        `/api/youtube-transcript?url=${encodeURIComponent(currentYouTubeUrl)}&lang=${encodeURIComponent(langCode)}`
      );
      const data = await res.json();
      if (data.success && data.segments) {
        const segs: TranscriptSegment[] = data.segments;
        setTranscriptResult(segs);
        setSelectedYoutubeLang(langCode);
        const duration = segs.length > 0 ? segs[segs.length - 1].end : 0;
        setTotalDuration(duration);

        if (sessionId) {
          saveEntry({
            id: sessionId,
            title: sourceTitle,
            date: new Date().toISOString(),
            duration,
            sourceType: "youtube",
            youtubeUrl: currentYouTubeUrl,
            youtubeVideoId: youtubeVideoId || undefined,
            youtubeLanguages,
            selectedYoutubeLang: langCode,
            originalLanguageSetting: selectedLanguage,
            segments: segs,
          });
        }
        notify({ message: `Switched captions to ${langCode}`, tone: "ok" });
      }
    } catch {
      notify({ message: "Failed to switch YouTube caption track", tone: "err" });
    } finally {
      setIsYouTubeLoading(false);
    }
  };

  const handleSegmentsUpdate = (nextSegments: TranscriptSegment[]) => {
    setTranscriptResult(nextSegments);
    if (sessionId && resultsSource) {
      const duration =
        nextSegments.length > 0
          ? nextSegments[nextSegments.length - 1].end
          : totalDuration;
      saveEntry({
        id: sessionId,
        title: sourceTitle,
        date: new Date().toISOString(),
        duration,
        sourceType: resultsSource,
        youtubeUrl: currentYouTubeUrl || undefined,
        youtubeVideoId: youtubeVideoId || undefined,
        youtubeLanguages:
          youtubeLanguages.length > 0 ? youtubeLanguages : undefined,
        selectedYoutubeLang,
        originalLanguageSetting: selectedLanguage,
        segments: nextSegments,
      });
    }
  };

  const handleLoadHistoryEntry = (entry: HistoryEntry) => {
    terminateWorker();
    revokeMediaUrl();
    setHeroError(null);
    setSessionId(entry.id);
    setResultsSource(entry.sourceType);
    setSourceTitle(entry.title);
    setTranscriptResult(entry.segments);
    setTotalDuration(entry.duration);
    setCurrentYouTubeUrl(entry.youtubeUrl || "");
    setYoutubeVideoId(
      entry.youtubeVideoId ||
        (entry.youtubeUrl ? extractYouTubeVideoId(entry.youtubeUrl) : null)
    );
    setYoutubeLanguages(entry.youtubeLanguages || []);
    setSelectedYoutubeLang(entry.selectedYoutubeLang || "default");
    if (entry.originalLanguageSetting) {
      setSelectedLanguage(entry.originalLanguageSetting);
    }
    setIsVideoFile(false);
    notify({ message: `Loaded "${entry.title}"`, tone: "info" });
  };

  const handleReset = () => {
    terminateWorker();
    revokeMediaUrl();
    setHeroError(null);
    setSessionId(null);
    setTranscriptResult(null);
    setResultsSource(null);
    setSourceTitle("");
    setYoutubeLanguages([]);
    setSelectedYoutubeLang("default");
    setCurrentYouTubeUrl("");
    setYoutubeVideoId(null);
    setIsVideoFile(false);
  };

  const showWorkspace = Boolean(transcriptResult && resultsSource && !isWhisperProcessing);
  const showProcessing = isWhisperProcessing;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        hasActiveSession={showWorkspace || showProcessing}
        isLiveProcessing={showProcessing}
        historyCount={historyEntries.length}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onNewSession={handleReset}
      />

      <main className="flex-1 flex flex-col">
        {!showProcessing && !showWorkspace && (
          <HeroInput
            selectedLanguage={selectedLanguage}
            onLanguageChange={setSelectedLanguage}
            quality={quality}
            onQualityChange={setQuality}
            scriptTarget={scriptTarget}
            onScriptTargetChange={setScriptTarget}
            onSubmitYouTube={handleYouTubeSubmit}
            onSubmitFile={handleFileSubmit}
            isLoading={isYouTubeLoading}
            externalError={heroError}
            onClearExternalError={() => setHeroError(null)}
          />
        )}

        {showProcessing && (
          <ProcessingPanel
            progressState={progressState}
            quality={quality}
            liveSegments={liveSegments}
            scriptTarget={scriptTarget}
            originalLanguageSetting={selectedLanguage}
            sourceLabel={sourceTitle}
            onCancel={handleReset}
          />
        )}

        {showWorkspace && transcriptResult && resultsSource && (
          <TranscriptWorkspace
            segments={transcriptResult}
            onSegmentsChange={handleSegmentsUpdate}
            totalDuration={totalDuration}
            sourceType={resultsSource}
            sourceTitle={sourceTitle}
            youtubeVideoId={youtubeVideoId}
            mediaObjectUrl={mediaObjectUrl}
            isVideoFile={isVideoFile}
            youtubeLanguages={youtubeLanguages}
            selectedYoutubeLang={selectedYoutubeLang}
            onYoutubeLangChange={handleYouTubeLangChange}
            isYoutubeLangLoading={isYouTubeLoading}
            originalLanguageSetting={selectedLanguage}
            scriptTarget={scriptTarget}
            onScriptTargetChange={setScriptTarget}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-line py-4 px-4 text-center text-xs text-ink-muted">
        <span>
          Timestamp Transcript · In-browser Whisper AI &amp; YouTube Studio Console · Press{" "}
          <kbd className="px-1.5 py-0.5 rounded bg-elevated border border-line font-mono-tabular text-[11px] text-ink">
            ?
          </kbd>{" "}
          for shortcuts
        </span>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        entries={historyEntries}
        activeSessionId={sessionId}
        onClose={() => setHistoryOpen(false)}
        onSelectEntry={handleLoadHistoryEntry}
        onDeleteEntry={(id) => {
          deleteEntry(id);
          notify({ message: "Removed from history", tone: "info" });
        }}
        onClearAll={() => {
          clearAll();
          notify({ message: "History cleared", tone: "info" });
        }}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
