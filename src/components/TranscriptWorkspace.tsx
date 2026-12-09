"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Languages,
  List,
  BookOpen,
  Search,
  X,
} from "lucide-react";
import { Button, Card, Chip, Waveform } from "@/components/ui";
import { MediaPlayer, MediaPlayerHandle } from "@/components/MediaPlayer";
import { ExportToolbar } from "@/components/ExportToolbar";
import { ChaptersView } from "@/components/ChaptersView";
import { formatTimestamp } from "@/lib/formatters";
import {
  SCRIPT_OPTIONS,
  ScriptTarget,
  transformSegmentText,
} from "@/lib/scriptAdapter";
import { TranscriptSegment, YouTubeLanguageTrack } from "@/types";

export interface DisplaySegment extends TranscriptSegment {
  displayText: string;
}

interface TranscriptWorkspaceProps {
  segments: TranscriptSegment[];
  onSegmentsChange: (nextSegments: TranscriptSegment[]) => void;
  totalDuration?: number;
  sourceType: "upload" | "youtube";
  sourceTitle: string;
  youtubeVideoId?: string | null;
  mediaObjectUrl?: string | null;
  isVideoFile?: boolean;
  youtubeLanguages?: YouTubeLanguageTrack[];
  selectedYoutubeLang?: string;
  onYoutubeLangChange?: (langCode: string) => void;
  isYoutubeLangLoading?: boolean;
  originalLanguageSetting?: string;
  scriptTarget: ScriptTarget;
  onScriptTargetChange: (next: ScriptTarget) => void;
  onNotify: (opts: {
    message: string;
    tone?: "ok" | "err" | "info";
    actionLabel?: string;
    onAction?: () => void;
  }) => void;
  onOpenShortcuts?: () => void;
}

const VIRTUALIZATION_THRESHOLD = 500;
const ESTIMATED_ROW_HEIGHT = 68;
const OVERSCAN_ROWS = 10;

export function TranscriptWorkspace({
  segments,
  onSegmentsChange,
  totalDuration,
  sourceType,
  sourceTitle,
  youtubeVideoId,
  mediaObjectUrl,
  isVideoFile = false,
  youtubeLanguages,
  selectedYoutubeLang,
  onYoutubeLangChange,
  isYoutubeLangLoading = false,
  originalLanguageSetting,
  scriptTarget,
  onScriptTargetChange,
  onNotify,
}: TranscriptWorkspaceProps) {
  const playerRef = useRef<MediaPlayerHandle>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Map<string | number, HTMLDivElement>>(new Map());
  const isProgrammaticScrollRef = useRef(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [detectedDuration, setDetectedDuration] = useState<number | undefined>(
    totalDuration
  );
  const [viewMode, setViewMode] = useState<"lines" | "chapters">("lines");

  // Search & match navigation
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  // Selection & inline editing
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | number | null>(
    null
  );
  const [editingSegmentId, setEditingSegmentId] = useState<string | number | null>(
    null
  );
  const [editingDraft, setEditingDraft] = useState("");

  // Auto-scroll & manual override
  const [autoScrollPaused, setAutoScrollPaused] = useState(false);

  // Virtualization scroll state
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(560);
  const [measuredHeights, setMeasuredHeights] = useState<Record<string, number>>({});
  const pendingHeightsRef = useRef<Record<string, number>>({});
  const measureRafRef = useRef<number | null>(null);

  const effectiveDuration = detectedDuration ?? totalDuration;
  const forceHours =
    (effectiveDuration !== undefined && effectiveDuration >= 3600) ||
    segments.some((s) => s.end >= 3600);

  // Compute displayed text synchronously for instant script toggle
  const displaySegments: DisplaySegment[] = useMemo(() => {
    return segments.map((seg) => ({
      ...seg,
      displayText: transformSegmentText(
        seg,
        scriptTarget,
        originalLanguageSetting
      ),
    }));
  }, [segments, scriptTarget, originalLanguageSetting]);

  const exportSegments = useMemo(
    () =>
      displaySegments.map((s) => ({
        id: s.id,
        start: s.start,
        end: s.end,
        text: s.displayText,
      })),
    [displaySegments]
  );

  // Active segment matching playback position
  const activeSegmentIndex = useMemo(() => {
    if (displaySegments.length === 0) return -1;
    for (let i = 0; i < displaySegments.length; i++) {
      const seg = displaySegments[i];
      const next = displaySegments[i + 1];
      const upper = next ? next.start : Math.max(seg.end, seg.start + 0.5);
      if (currentTime >= seg.start && currentTime < upper) {
        return i;
      }
    }
    // If playback is past the last segment
    const last = displaySegments[displaySegments.length - 1];
    if (currentTime >= last.start) return displaySegments.length - 1;
    return -1;
  }, [displaySegments, currentTime]);

  const activeSegmentId =
    activeSegmentIndex >= 0 ? displaySegments[activeSegmentIndex]?.id : null;

  // Search matching indices inside displaySegments
  const searchMatchIndices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const indices: number[] = [];
    displaySegments.forEach((seg, idx) => {
      if (seg.displayText.toLowerCase().includes(q)) {
        indices.push(idx);
      }
    });
    return indices;
  }, [displaySegments, searchQuery]);

  const safeMatchIdx =
    searchMatchIndices.length > 0
      ? Math.min(activeMatchIdx, searchMatchIndices.length - 1)
      : 0;
  const focusedSearchSegIdx =
    searchMatchIndices.length > 0 ? searchMatchIndices[safeMatchIdx] : -1;

  const isVirtualized =
    viewMode === "lines" && displaySegments.length > VIRTUALIZATION_THRESHOLD;

  // Compute virtualized offsets
  const virtualMetrics = useMemo(() => {
    if (!isVirtualized) return null;
    const offsets: number[] = new Array(displaySegments.length);
    let total = 0;
    for (let i = 0; i < displaySegments.length; i++) {
      offsets[i] = total;
      const key = String(displaySegments[i].id);
      total += measuredHeights[key] ?? ESTIMATED_ROW_HEIGHT;
    }

    // Binary search for start index
    let lo = 0;
    let hi = displaySegments.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (offsets[mid] < scrollTop) lo = mid + 1;
      else hi = mid;
    }
    const startIdx = Math.max(0, lo - OVERSCAN_ROWS);

    const endScroll = scrollTop + viewportHeight;
    let endIdx = startIdx;
    while (endIdx < displaySegments.length && offsets[endIdx] < endScroll) {
      endIdx++;
    }
    endIdx = Math.min(displaySegments.length, endIdx + OVERSCAN_ROWS);

    return { offsets, totalHeight: total, startIdx, endIdx };
  }, [isVirtualized, displaySegments, measuredHeights, scrollTop, viewportHeight]);

  // Observe viewport height for virtualization
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateHeight = () => setViewportHeight(el.clientHeight || 560);
    updateHeight();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, []);

  const scrollToSegmentIndex = useCallback(
    (idx: number, smooth = true) => {
      if (idx < 0 || idx >= displaySegments.length) return;
      const seg = displaySegments[idx];
      const container = scrollContainerRef.current;
      if (!container) return;

      isProgrammaticScrollRef.current = true;
      if (isVirtualized && virtualMetrics) {
        const targetTop = Math.max(0, virtualMetrics.offsets[idx] - container.clientHeight * 0.25);
        container.scrollTo({
          top: targetTop,
          behavior: smooth ? "smooth" : "auto",
        });
      } else {
        const rowEl = rowRefs.current.get(seg.id);
        rowEl?.scrollIntoView({
          block: "nearest",
          behavior: smooth ? "smooth" : "auto",
        });
      }

      window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 320);
    },
    [displaySegments, isVirtualized, virtualMetrics]
  );

  // Auto-scroll active line into view unless paused by manual scrolling
  useEffect(() => {
    if (
      autoScrollPaused ||
      activeSegmentIndex < 0 ||
      viewMode !== "lines" ||
      editingSegmentId !== null
    ) {
      return;
    }
    scrollToSegmentIndex(activeSegmentIndex, true);
  }, [activeSegmentIndex, autoScrollPaused, viewMode, editingSegmentId, scrollToSegmentIndex]);

  const handleManualScrollIntent = () => {
    if (!isProgrammaticScrollRef.current && isPlaying) {
      setAutoScrollPaused(true);
    }
  };

  const handleJumpToLive = () => {
    setAutoScrollPaused(false);
    if (activeSegmentIndex >= 0) {
      scrollToSegmentIndex(activeSegmentIndex, true);
    }
  };

  const handleSeek = useCallback((seconds: number, segId?: string | number) => {
    if (segId !== undefined) {
      setSelectedSegmentId(segId);
    }
    playerRef.current?.seekTo(seconds);
  }, []);

  const handleCopySegment = useCallback(
    async (seg: DisplaySegment) => {
      const line = `${formatTimestamp(seg.start, forceHours)} ${seg.displayText.trim()}`;
      try {
        await navigator.clipboard.writeText(line);
        onNotify({ message: "Line copied with timestamp", tone: "ok" });
      } catch {
        onNotify({ message: "Clipboard permission denied", tone: "err" });
      }
    },
    [forceHours, onNotify]
  );

  // Inline editing handlers
  const beginInlineEdit = (seg: DisplaySegment) => {
    setEditingSegmentId(seg.id);
    setEditingDraft(seg.displayText);
  };

  const commitInlineEdit = (seg: DisplaySegment) => {
    const trimmed = editingDraft.trim();
    setEditingSegmentId(null);
    if (!trimmed || trimmed === seg.displayText.trim()) return;

    const previousSegments = segments;
    const nextSegments = segments.map((item) => {
      if (item.id !== seg.id) return item;
      return {
        ...item,
        text: trimmed,
        originalHindiText: undefined,
      };
    });

    onSegmentsChange(nextSegments);
    onNotify({
      message: "Line updated",
      tone: "ok",
      actionLabel: "Undo",
      onAction: () => {
        onSegmentsChange(previousSegments);
        onNotify({ message: "Edit reverted", tone: "info" });
      },
    });
  };

  const cancelInlineEdit = () => {
    setEditingSegmentId(null);
    setEditingDraft("");
  };

  // Search next/prev
  const goToMatch = (direction: 1 | -1) => {
    if (searchMatchIndices.length === 0) return;
    const nextIdx =
      (safeMatchIdx + direction + searchMatchIndices.length) %
      searchMatchIndices.length;
    setActiveMatchIdx(nextIdx);
    setAutoScrollPaused(true);
    scrollToSegmentIndex(searchMatchIndices[nextIdx], true);
  };

  // Global keyboard shortcuts inside workspace
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "/" && !isTyping && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (isTyping) return;

      const isButtonFocused =
        target && (target.tagName === "BUTTON" || target.tagName === "A");

      if (e.code === "Space" && !isButtonFocused) {
        e.preventDefault();
        playerRef.current?.togglePlayPause();
      } else if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        playerRef.current?.seekBy(-5);
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        playerRef.current?.seekBy(5);
      } else if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "c" &&
        selectedSegmentId !== null
      ) {
        const selection = window.getSelection()?.toString();
        if (selection) return; // Keep native text selection copy intact
        const targetSeg = displaySegments.find((s) => s.id === selectedSegmentId);
        if (targetSeg) {
          e.preventDefault();
          void handleCopySegment(targetSeg);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedSegmentId, displaySegments, handleCopySegment]);

  // Highlight search term in text
  const renderHighlightedText = (text: string, isFocusedMatch: boolean) => {
    const q = searchQuery.trim();
    if (!q) return text;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = text.split(new RegExp(`(${escaped})`, "gi"));
    return parts.map((part, idx) =>
      part.toLowerCase() === q.toLowerCase() ? (
        <mark
          key={idx}
          className={`px-0.5 rounded font-semibold ${
            isFocusedMatch
              ? "bg-accent text-accent-ink ring-2 ring-accent/50"
              : "bg-accent-soft text-accent"
          }`}
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  const renderSegmentRow = (seg: DisplaySegment, idx: number) => {
    const isActive = seg.id === activeSegmentId;
    const isSelected = seg.id === selectedSegmentId;
    const isEditing = seg.id === editingSegmentId;
    const isMatch =
      searchQuery.trim().length > 0 &&
      seg.displayText.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const isFocusedMatch = idx === focusedSearchSegIdx;

    return (
      <div
        key={seg.id}
        ref={(node) => {
          if (node) {
            rowRefs.current.set(seg.id, node);
            if (isVirtualized) {
              const h = node.getBoundingClientRect().height;
              const key = String(seg.id);
              const existing =
                pendingHeightsRef.current[key] ?? measuredHeights[key] ?? 0;
              if (h > 0 && Math.abs(existing - h) > 2) {
                pendingHeightsRef.current[key] = h;
                if (measureRafRef.current === null) {
                  measureRafRef.current = window.requestAnimationFrame(() => {
                    measureRafRef.current = null;
                    const batch = pendingHeightsRef.current;
                    pendingHeightsRef.current = {};
                    setMeasuredHeights((prev) => ({ ...prev, ...batch }));
                  });
                }
              }
            }
          } else {
            rowRefs.current.delete(seg.id);
          }
        }}
        onClick={() => setSelectedSegmentId(seg.id)}
        className={`group relative rounded-xl px-3 py-2.5 transition-colors duration-150 border ${
          isActive
            ? "bg-accent-soft/80 border-accent/45"
            : isFocusedMatch
              ? "bg-elevated border-accent/50"
              : isSelected
                ? "bg-elevated border-line-strong"
                : isMatch
                  ? "bg-elevated/60 border-line"
                  : "bg-transparent border-transparent hover:bg-elevated/55 hover:border-line"
        }`}
      >
        <div className="flex items-start gap-3">
          {/* Clickable mono timestamp chip */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSeek(seg.start, seg.id);
            }}
            aria-label={`Seek to ${formatTimestamp(seg.start, forceHours)}`}
            title="Seek to this timestamp"
            className={`shrink-0 mt-0.5 px-2 py-1 rounded-lg font-mono-tabular text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isActive
                ? "bg-accent text-accent-ink shadow-xs"
                : "bg-elevated text-accent border border-line hover:border-accent/50 hover:bg-accent-soft"
            }`}
          >
            {formatTimestamp(seg.start, forceHours)}
          </button>

          {/* Line text or inline editor */}
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
                <textarea
                  autoFocus
                  rows={2}
                  value={editingDraft}
                  onChange={(e) => setEditingDraft(e.target.value)}
                  onBlur={() => commitInlineEdit(seg)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      commitInlineEdit(seg);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      cancelInlineEdit();
                    }
                  }}
                  aria-label="Edit transcript line"
                  className="w-full p-2 rounded-lg bg-canvas border border-accent text-sm sm:text-base text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none"
                />
                <p className="text-[11px] font-mono-tabular text-ink-muted">
                  Enter to save · Esc to cancel
                </p>
              </div>
            ) : (
              <p
                onDoubleClick={() => beginInlineEdit(seg)}
                onClick={() => handleSeek(seg.start, seg.id)}
                title="Click to seek · Double-click to edit"
                className={`text-sm sm:text-[15px] leading-relaxed cursor-pointer ${
                  isActive ? "text-ink font-medium" : "text-ink/90"
                }`}
              >
                {renderHighlightedText(seg.displayText, isFocusedMatch)}
              </p>
            )}
          </div>

          {/* Hover actions: edit & copy */}
          {!isEditing && (
            <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity shrink-0">
              <Button
                variant="ghost"
                size="xs"
                iconOnly
                onClick={(e) => {
                  e.stopPropagation();
                  beginInlineEdit(seg);
                }}
                aria-label="Edit line"
                title="Edit line (or double-click text)"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                iconOnly
                onClick={(e) => {
                  e.stopPropagation();
                  void handleCopySegment(seg);
                }}
                aria-label="Copy line with timestamp"
                title="Copy line (Cmd/Ctrl+C)"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>

        {/* Animated waveform underline on active playing line */}
        {isActive && (
          <div className="mt-2 pt-0.5">
            <Waveform active={isPlaying} variant="line" />
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 flex-1">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,430px)_1fr] gap-5 items-start">
        {/* Left Column: Media Player (sticky top on mobile AND desktop) */}
        <aside className="sticky top-14 z-20 lg:top-20 space-y-3 bg-canvas/95 backdrop-blur-sm pb-2 lg:pb-0">
          <MediaPlayer
            ref={playerRef}
            sourceType={sourceType}
            youtubeVideoId={youtubeVideoId}
            mediaObjectUrl={mediaObjectUrl}
            isVideoFile={isVideoFile}
            title={sourceTitle}
            totalDuration={effectiveDuration}
            currentTime={currentTime}
            isPlaying={isPlaying}
            onTimeUpdate={setCurrentTime}
            onPlayStateChange={setIsPlaying}
            onDurationDetected={setDetectedDuration}
          />

          {/* Compact Source Metadata Card */}
          <Card padding="sm" className="hidden lg:block space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-ink-muted">
                  {sourceType === "youtube" ? "YouTube Source" : "Local Media"}
                </p>
                <h2 className="text-sm font-semibold text-ink truncate mt-0.5">
                  {sourceTitle}
                </h2>
              </div>
              <Chip tone="neutral" mono>
                {displaySegments.length} lines
              </Chip>
            </div>

            {/* YouTube Caption Track Switcher */}
            {sourceType === "youtube" &&
              youtubeLanguages &&
              youtubeLanguages.length > 1 && (
                <div className="pt-2 border-t border-line flex items-center justify-between gap-2">
                  <label
                    htmlFor="yt-track-select"
                    className="text-xs text-ink-muted flex items-center gap-1.5"
                  >
                    <Languages className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>Captions</span>
                  </label>
                  <select
                    id="yt-track-select"
                    value={selectedYoutubeLang}
                    disabled={isYoutubeLangLoading}
                    onChange={(e) => onYoutubeLangChange?.(e.target.value)}
                    className="h-8 px-2.5 rounded-lg bg-elevated border border-line text-xs text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent/30"
                  >
                    {youtubeLanguages.map((track) => (
                      <option key={track.code} value={track.code} className="bg-surface text-ink">
                        {track.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
          </Card>
        </aside>

        {/* Right Column: Transcript Studio Console */}
        <div className="min-w-0 space-y-3">
          {/* Toolbar Card */}
          <Card padding="sm" className="space-y-3 border-line-strong">
            {/* Row 1: View toggle + Script Toggle + Export Slot */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {/* Lines vs Chapters Switcher */}
                <div className="inline-flex p-0.5 rounded-xl bg-elevated border border-line">
                  <button
                    type="button"
                    onClick={() => setViewMode("lines")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      viewMode === "lines"
                        ? "bg-accent text-accent-ink font-semibold"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Transcript</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("chapters")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                      viewMode === "chapters"
                        ? "bg-accent text-accent-ink font-semibold"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Chapters</span>
                  </button>
                </div>

                {/* Quick Native / English / Hindi toggle + 76-script dropdown */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex p-0.5 rounded-xl bg-elevated border border-line">
                    <button
                      type="button"
                      onClick={() => onScriptTargetChange("native")}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        scriptTarget === "native"
                          ? "bg-surface text-ink border border-line-strong"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      Native
                    </button>
                    <button
                      type="button"
                      onClick={() => onScriptTargetChange("roman")}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        scriptTarget === "roman"
                          ? "bg-surface text-ink border border-line-strong"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      Roman
                    </button>
                    <button
                      type="button"
                      onClick={() => onScriptTargetChange("devanagari")}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        scriptTarget === "devanagari"
                          ? "bg-surface text-ink border border-line-strong"
                          : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      Hindi
                    </button>
                  </div>
                  <select
                    aria-label="Script display (76 scripts)"
                    value={scriptTarget}
                    onChange={(e) =>
                      onScriptTargetChange(e.target.value as ScriptTarget)
                    }
                    className="h-8 max-w-44 px-2 rounded-xl bg-elevated border border-line text-xs text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent/30"
                  >
                    {SCRIPT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id} className="bg-surface text-ink">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Export & Copy Toolbar */}
              <ExportToolbar
                segments={exportSegments}
                title={sourceTitle}
                duration={effectiveDuration}
                onNotify={onNotify}
              />
            </div>

            {/* Row 2: Search + Match Nav */}
            {viewMode === "lines" && (
              <div className="flex items-center gap-2 pt-2 border-t border-line">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setActiveMatchIdx(0);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && searchMatchIndices.length > 0) {
                        e.preventDefault();
                        goToMatch(e.shiftKey ? -1 : 1);
                      }
                    }}
                    placeholder="Search transcript… (press /)"
                    aria-label="Search transcript"
                    className="w-full h-9 pl-9 pr-8 rounded-xl bg-elevated border border-line focus:border-accent text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/25"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setActiveMatchIdx(0);
                      }}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {searchQuery.trim() && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Chip tone={searchMatchIndices.length > 0 ? "accent" : "err"} mono>
                      {searchMatchIndices.length > 0
                        ? `${safeMatchIdx + 1}/${searchMatchIndices.length}`
                        : "0 matches"}
                    </Chip>
                    <Button
                      variant="secondary"
                      size="xs"
                      iconOnly
                      disabled={searchMatchIndices.length === 0}
                      onClick={() => goToMatch(-1)}
                      aria-label="Previous search match"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      iconOnly
                      disabled={searchMatchIndices.length === 0}
                      onClick={() => goToMatch(1)}
                      aria-label="Next search match"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Main Content Area: Lines OR Chapters */}
          {viewMode === "chapters" ? (
            <ChaptersView
              segments={exportSegments}
              forceHours={forceHours}
              onSeek={(t) => handleSeek(t)}
              onNotify={onNotify}
            />
          ) : (
            <Card padding="none" className="relative overflow-hidden border-line-strong">
              {/* Subheader */}
              <div className="px-4 py-2.5 border-b border-line bg-elevated/40 flex items-center justify-between text-[11px] font-mono-tabular text-ink-muted">
                <span>Click line to seek · Double-click text to edit</span>
                <span>
                  {isVirtualized ? "Virtualized · " : ""}
                  {displaySegments.length} segments
                </span>
              </div>

              {displaySegments.length === 0 ? (
                <div className="py-14 px-6 text-center space-y-2">
                  <p className="font-display text-base font-semibold text-ink">
                    No transcript lines yet
                  </p>
                  <p className="text-xs text-ink-muted">
                    Upload an audio/video file or paste a captioned YouTube link to generate segments.
                  </p>
                </div>
              ) : (
                <div
                  ref={scrollContainerRef}
                  onWheel={handleManualScrollIntent}
                  onTouchMove={handleManualScrollIntent}
                  onScroll={(e) => {
                    if (isVirtualized) {
                      setScrollTop(e.currentTarget.scrollTop);
                    }
                  }}
                  className="max-h-[68vh] overflow-y-auto studio-scroll p-2.5 sm:p-3 space-y-1"
                >
                  {isVirtualized && virtualMetrics ? (
                    <div
                      style={{
                        height: `${virtualMetrics.totalHeight}px`,
                        position: "relative",
                      }}
                    >
                      <div
                        style={{
                          transform: `translateY(${
                            virtualMetrics.offsets[virtualMetrics.startIdx] || 0
                          }px)`,
                        }}
                        className="space-y-1"
                      >
                        {displaySegments
                          .slice(virtualMetrics.startIdx, virtualMetrics.endIdx)
                          .map((seg, offsetIdx) =>
                            renderSegmentRow(seg, virtualMetrics.startIdx + offsetIdx)
                          )}
                      </div>
                    </div>
                  ) : (
                    displaySegments.map((seg, idx) => renderSegmentRow(seg, idx))
                  )}
                </div>
              )}

              {/* Floating "Jump to live" pill when auto-scroll is paused */}
              {autoScrollPaused && activeSegmentIndex >= 0 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 animate-studio-fade">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleJumpToLive}
                    className="rounded-full shadow-xl"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Jump to live</span>
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
