"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, Play } from "lucide-react";
import { Button, Card, Chip } from "@/components/ui";
import {
  buildChapters,
  ExportSegmentInput,
  generateYouTubeChaptersText,
} from "@/lib/exportAdapter";
import { formatTimestamp } from "@/lib/formatters";

interface ChaptersViewProps {
  segments: ExportSegmentInput[];
  forceHours: boolean;
  onSeek: (seconds: number) => void;
  onNotify: (opts: { message: string; tone?: "ok" | "err" | "info" }) => void;
}

export function ChaptersView({
  segments,
  forceHours,
  onSeek,
  onNotify,
}: ChaptersViewProps) {
  const [copiedChapters, setCopiedChapters] = useState(false);

  const chapters = useMemo(() => buildChapters(segments, 120), [segments]);
  const youtubeDescriptionText = useMemo(
    () => generateYouTubeChaptersText(chapters),
    [chapters]
  );

  const handleCopyChapters = async () => {
    try {
      await navigator.clipboard.writeText(youtubeDescriptionText);
      setCopiedChapters(true);
      window.setTimeout(() => setCopiedChapters(false), 1800);
      onNotify({
        message: "YouTube chapters copied to clipboard",
        tone: "ok",
      });
    } catch {
      onNotify({ message: "Clipboard permission denied", tone: "err" });
    }
  };

  if (chapters.length === 0) {
    return (
      <Card padding="lg" className="text-center border-line-strong">
        <p className="font-display text-base font-semibold text-ink">
          No chapters available
        </p>
        <p className="text-xs text-ink-muted mt-1">
          Chapters are grouped automatically into ~2-minute blocks once transcript lines are loaded.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* YouTube Description Ready Box */}
      <Card padding="md" className="border-line-strong space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-ink">
              YouTube Description Chapters
            </h3>
            <p className="text-xs text-ink-muted">
              Grouped in ~2-minute intervals · ready to paste into your video description.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleCopyChapters}
            aria-label="Copy YouTube chapters"
          >
            {copiedChapters ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copiedChapters ? "Copied!" : "Copy Chapters"}</span>
          </Button>
        </div>

        <pre className="p-3 rounded-xl bg-elevated border border-line text-xs font-mono-tabular text-ink overflow-x-auto leading-relaxed whitespace-pre-wrap">
          {youtubeDescriptionText}
        </pre>
      </Card>

      {/* Expandable Chapter Cards */}
      <div className="space-y-3">
        {chapters.map((chapter) => (
          <Card key={chapter.index} padding="md" className="space-y-2.5 border-line">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onSeek(chapter.start)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent-soft text-accent border border-accent/30 hover:bg-accent hover:text-accent-ink font-mono-tabular text-xs font-semibold transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>{formatTimestamp(chapter.start, forceHours)}</span>
                </button>
                <h4 className="font-display text-sm font-bold text-ink truncate">
                  {chapter.title}
                </h4>
              </div>
              <Chip tone="neutral" mono>
                Ch. {chapter.index}
              </Chip>
            </div>

            <p className="text-sm text-ink/90 leading-relaxed">
              {chapter.segments.map((s) => s.text.trim()).join(" ")}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
