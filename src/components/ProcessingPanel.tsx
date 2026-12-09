"use client";

import React, { useEffect, useRef } from "react";
import { HardDrive, X } from "lucide-react";
import { Button, Card, Chip, ProgressBar, Waveform } from "@/components/ui";
import { formatTimestamp } from "@/lib/formatters";
import { adaptProgressState, ProcessingStageKey } from "@/lib/progressAdapter";
import { ScriptTarget, transformSegmentText } from "@/lib/scriptAdapter";
import { ModelQuality, ProgressState, TranscriptSegment } from "@/types";

interface ProcessingPanelProps {
  progressState: ProgressState;
  quality: ModelQuality;
  liveSegments: TranscriptSegment[];
  scriptTarget: ScriptTarget;
  originalLanguageSetting?: string;
  sourceLabel?: string;
  onCancel: () => void;
}

const STAGES: Array<{ key: ProcessingStageKey; label: string }> = [
  { key: "downloading", label: "Downloading model" },
  { key: "loading", label: "Loading" },
  { key: "transcribing", label: "Transcribing" },
];

export function ProcessingPanel({
  progressState,
  liveSegments,
  scriptTarget,
  originalLanguageSetting,
  sourceLabel,
  onCancel,
}: ProcessingPanelProps) {
  const adapted = adaptProgressState(progressState);
  const streamContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = streamContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [liveSegments.length]);

  const activeStageIdx = STAGES.findIndex((s) => s.key === adapted.stageKey);

  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="w-full max-w-3xl mx-auto py-8 sm:py-12 px-3 sm:px-6 space-y-5"
    >
      <Card padding="none" className="overflow-hidden border-line-strong shadow-2xl">
        <Waveform active variant="line" />

        <div className="p-5 sm:p-7 space-y-5">
          {/* Header row — clean stage + percentage only */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-accent-soft border border-accent/30 flex items-center justify-center shrink-0">
                <Waveform active bars={7} className="h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-ink tracking-tight">
                    {adapted.stageLabel}
                  </h2>
                  <Chip tone="accent" mono>
                    {adapted.percent}%
                  </Chip>
                </div>
                <p className="text-xs sm:text-sm text-ink-muted truncate mt-0.5">
                  {sourceLabel ? `${sourceLabel} · ` : ""}
                  {adapted.subtitle}
                </p>
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              onClick={onCancel}
              aria-label="Cancel transcription"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </Button>
          </div>

          {/* 3-Stage Stepper */}
          <div className="grid grid-cols-3 gap-2">
            {STAGES.map((stage, idx) => {
              const isDone = idx < activeStageIdx;
              const isCurrent = idx === activeStageIdx;
              return (
                <div
                  key={stage.key}
                  className={`px-3 py-2 rounded-xl border text-xs transition-colors duration-200 ${
                    isCurrent
                      ? "bg-accent-soft border-accent/40 text-ink font-semibold"
                      : isDone
                        ? "bg-ok-soft border-ok/30 text-ok font-medium"
                        : "bg-elevated/60 border-line text-ink-subtle"
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-mono-tabular text-[11px] opacity-80">
                      0{idx + 1}
                    </span>
                    <span className="truncate">
                      {stage.key === "transcribing" &&
                      adapted.chunkCurrent &&
                      adapted.chunkTotal
                        ? `Chunk ${adapted.chunkCurrent}/${adapted.chunkTotal}`
                        : stage.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Progress Track */}
          <ProgressBar value={adapted.percent} label={adapted.stageLabel} />

          {/* Friendly browser cache reassurance */}
          <div className="flex items-center gap-2 pt-3 border-t border-line text-xs text-ink-muted">
            <HardDrive className="w-3.5 h-3.5 text-ok shrink-0" aria-hidden="true" />
            <span>
              Model weights are cached in your browser after the first load — subsequent runs start instantly.
            </span>
          </div>
        </div>
      </Card>

      {/* Live streaming lines preview */}
      {liveSegments.length > 0 && (
        <Card padding="md" className="space-y-3 border-line">
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              <span className="text-xs font-mono-tabular uppercase tracking-wider text-ink-muted">
                Live Transcript Stream
              </span>
            </div>
            <Chip tone="neutral" mono>
              {liveSegments.length} lines
            </Chip>
          </div>

          <div
            ref={streamContainerRef}
            className="max-h-72 overflow-y-auto studio-scroll space-y-2 pr-1"
          >
            {liveSegments.map((seg) => {
              const displayText = transformSegmentText(
                seg,
                scriptTarget,
                originalLanguageSetting
              );
              return (
                <div
                  key={seg.id}
                  className="animate-studio-fade flex items-start gap-3 py-1.5 px-2 rounded-lg bg-elevated/50"
                >
                  <span className="font-mono-tabular text-xs font-semibold text-accent shrink-0 pt-0.5">
                    {formatTimestamp(seg.start)}
                  </span>
                  <p className="text-sm text-ink leading-relaxed">{displayText}</p>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </section>
  );
}
