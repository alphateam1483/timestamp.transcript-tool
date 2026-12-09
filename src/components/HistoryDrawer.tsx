"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Clock, FileAudio, Search, Trash2, X } from "lucide-react";
import { Button, Chip } from "@/components/ui";
import { YouTubeIcon } from "@/components/YouTubeIcon";
import { formatTimestamp } from "@/lib/formatters";
import { HistoryEntry } from "@/lib/historyStorage";

interface HistoryDrawerProps {
  open: boolean;
  entries: HistoryEntry[];
  activeSessionId?: string | null;
  onClose: () => void;
  onSelectEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

function formatHistoryDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function HistoryDrawer({
  open,
  entries,
  activeSessionId,
  onClose,
  onSelectEntry,
  onDeleteEntry,
  onClearAll,
}: HistoryDrawerProps) {
  const [filter, setFilter] = useState("");
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      prevFocused?.focus?.();
    };
  }, [open, onClose]);

  const filteredEntries = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.title.toLowerCase().includes(q));
  }, [entries, filter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Recent transcripts"
        className="w-full max-w-md h-full bg-surface border-l border-line-strong shadow-2xl flex flex-col animate-studio-fade"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink tracking-tight">
              Recent Transcripts
            </h2>
            <p className="text-xs text-ink-muted">
              Last 10 sessions saved locally in your browser.
            </p>
          </div>
          <Button
            ref={closeBtnRef}
            variant="ghost"
            size="sm"
            iconOnly
            onClick={onClose}
            aria-label="Close history"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Filter bar */}
        {entries.length > 0 && (
          <div className="px-4 py-3 border-b border-line flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter saved transcripts..."
                aria-label="Filter saved transcripts"
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-elevated border border-line focus:border-accent text-xs sm:text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/25"
              />
            </div>
            <Button
              variant="ghost"
              size="xs"
              onClick={onClearAll}
              className="text-err hover:text-err"
            >
              Clear all
            </Button>
          </div>
        )}

        {/* List */}
        <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-2">
          {filteredEntries.length === 0 ? (
            <div className="py-16 px-4 text-center space-y-2">
              <Clock className="w-8 h-8 text-ink-subtle mx-auto" aria-hidden="true" />
              <p className="font-display text-sm font-semibold text-ink">
                {entries.length === 0
                  ? "No transcripts saved yet"
                  : "No matches in history"}
              </p>
              <p className="text-xs text-ink-muted max-w-xs mx-auto">
                Completed YouTube and local media transcripts appear here automatically for quick recall.
              </p>
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const isCurrent = entry.id === activeSessionId;
              return (
                <div
                  key={entry.id}
                  className={`group rounded-xl border p-3 transition-colors ${
                    isCurrent
                      ? "bg-accent-soft/70 border-accent/40"
                      : "bg-elevated/60 border-line hover:border-line-strong hover:bg-elevated"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEntry(entry);
                        onClose();
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {entry.sourceType === "youtube" ? (
                          <YouTubeIcon className="w-3.5 h-3.5 text-accent shrink-0" />
                        ) : (
                          <FileAudio
                            className="w-3.5 h-3.5 text-accent shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-sm font-semibold text-ink truncate">
                          {entry.title}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
                        <span>{formatHistoryDate(entry.date)}</span>
                        <Chip tone="neutral" mono>
                          {formatTimestamp(entry.duration)}
                        </Chip>
                        <span className="font-mono-tabular">
                          {entry.segments.length} lines
                        </span>
                      </div>
                    </button>

                    <Button
                      variant="ghost"
                      size="xs"
                      iconOnly
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete ${entry.title} from history`}
                      className="opacity-70 group-hover:opacity-100 text-ink-muted hover:text-err shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
