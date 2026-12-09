"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Clock, Copy, Download } from "lucide-react";
import { Button } from "@/components/ui";
import {
  buildCopyPlainText,
  buildCopyTimestampedText,
  ExportFormat,
  ExportSegmentInput,
  exportTranscriptFile,
  TimestampGranularity,
} from "@/lib/exportAdapter";

interface ExportToolbarProps {
  segments: ExportSegmentInput[];
  title: string;
  duration?: number;
  onNotify: (opts: { message: string; tone?: "ok" | "err" | "info" }) => void;
}

const GRANULARITY_LABELS: Record<TimestampGranularity, string> = {
  line: "Every line",
  "30s": "Every 30s",
  "60s": "Every 1 min",
};

const FORMAT_OPTIONS: Array<{ id: ExportFormat; label: string; ext: string }> = [
  { id: "txt", label: "Plain Text", ext: ".txt" },
  { id: "srt", label: "SubRip Subtitles", ext: ".srt" },
  { id: "vtt", label: "WebVTT Captions", ext: ".vtt" },
  { id: "md", label: "Markdown Notes", ext: ".md" },
  { id: "json", label: "Structured JSON", ext: ".json" },
];

export function ExportToolbar({
  segments,
  title,
  duration,
  onNotify,
}: ExportToolbarProps) {
  const [granularity, setGranularity] = useState<TimestampGranularity>("line");
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedMode, setCopiedMode] = useState<"plain" | "timed" | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  const handleCopyPlain = async () => {
    const text = buildCopyPlainText(segments, granularity);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode("plain");
      window.setTimeout(() => setCopiedMode(null), 1800);
      onNotify({ message: "Transcript copied to clipboard", tone: "ok" });
    } catch {
      onNotify({ message: "Clipboard permission denied", tone: "err" });
    }
  };

  const handleCopyTimestamped = async () => {
    const text = buildCopyTimestampedText(segments, granularity, duration);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode("timed");
      window.setTimeout(() => setCopiedMode(null), 1800);
      onNotify({
        message: `Timestamped transcript copied (${GRANULARITY_LABELS[granularity]})`,
        tone: "ok",
      });
    } catch {
      onNotify({ message: "Clipboard permission denied", tone: "err" });
    }
  };

  const handleExport = (format: ExportFormat) => {
    setMenuOpen(false);
    exportTranscriptFile(format, segments, title, granularity, duration);
    onNotify({
      message: `Exported .${format} (${GRANULARITY_LABELS[granularity]})`,
      tone: "ok",
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      {/* Timestamp Granularity Selector */}
      <div className="inline-flex items-center gap-1 px-2 h-8 rounded-lg bg-elevated border border-line">
        <Clock className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
        <select
          aria-label="Timestamp granularity"
          value={granularity}
          onChange={(e) => setGranularity(e.target.value as TimestampGranularity)}
          className="bg-transparent text-xs text-ink font-medium cursor-pointer focus:outline-none"
        >
          <option value="line" className="bg-surface text-ink">
            Every line
          </option>
          <option value="30s" className="bg-surface text-ink">
            Every 30 s
          </option>
          <option value="60s" className="bg-surface text-ink">
            Every 1 min
          </option>
        </select>
      </div>

      {/* Copy All (plain text) */}
      <Button
        variant="secondary"
        size="sm"
        onClick={handleCopyPlain}
        disabled={segments.length === 0}
        aria-label="Copy all transcript text"
      >
        {copiedMode === "plain" ? (
          <Check className="w-3.5 h-3.5 text-ok" aria-hidden="true" />
        ) : (
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>Copy all</span>
      </Button>

      {/* Copy with Timestamps */}
      <Button
        variant="secondary"
        size="sm"
        onClick={handleCopyTimestamped}
        disabled={segments.length === 0}
        aria-label="Copy transcript with timestamps"
      >
        {copiedMode === "timed" ? (
          <Check className="w-3.5 h-3.5 text-ok" aria-hidden="true" />
        ) : (
          <Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">Copy w/ timestamps</span>
        <span className="sm:hidden">w/ time</span>
      </Button>

      {/* Export Dropdown */}
      <div ref={menuRef} className="relative">
        <Button
          variant="primary"
          size="sm"
          disabled={segments.length === 0}
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="Export transcript"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export</span>
          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
        </Button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-1.5 w-52 rounded-xl bg-surface border border-line-strong shadow-2xl py-1.5 z-30 animate-studio-fade"
          >
            {FORMAT_OPTIONS.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                role="menuitem"
                onClick={() => handleExport(fmt.id)}
                className="w-full px-3.5 py-2 text-left text-xs sm:text-sm text-ink hover:bg-elevated flex items-center justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-elevated"
              >
                <span>{fmt.label}</span>
                <span className="font-mono-tabular text-[11px] text-accent font-semibold">
                  {fmt.ext}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
