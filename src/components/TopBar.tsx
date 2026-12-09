"use client";

import React from "react";
import { History, HelpCircle, Sun, Moon, Plus } from "lucide-react";
import { Button, Waveform } from "@/components/ui";
import { useStudioTheme } from "@/lib/useTheme";

interface TopBarProps {
  hasActiveSession?: boolean;
  isLiveProcessing?: boolean;
  historyCount?: number;
  onOpenHistory?: () => void;
  onOpenShortcuts?: () => void;
  onNewSession?: () => void;
}

export function TopBar({
  hasActiveSession = false,
  isLiveProcessing = false,
  historyCount = 0,
  onOpenHistory,
  onOpenShortcuts,
  onNewSession,
}: TopBarProps) {
  const { theme, toggleTheme } = useStudioTheme();

  return (
    <header className="w-full border-b border-line bg-surface/85 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Brand mark */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onNewSession}
            className="flex items-center gap-2.5 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg px-1 py-0.5"
            aria-label="Timestamp Transcript home"
          >
            <div className="w-8 h-8 rounded-lg bg-elevated border border-line-strong flex items-center justify-center shrink-0 group-hover:border-accent/60 transition-colors">
              <Waveform active={isLiveProcessing} bars={5} className="h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm sm:text-base tracking-tight text-ink block truncate">
                Timestamp<span className="text-accent">.</span>Transcript
              </span>
            </div>
          </button>

          <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-elevated border border-line text-[11px] font-mono-tabular text-ink-muted">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isLiveProcessing ? "bg-accent animate-pulse" : "bg-ok"
              }`}
            />
            {isLiveProcessing ? "REC · LIVE" : "STUDIO CONSOLE"}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {hasActiveSession && onNewSession && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onNewSession}
              aria-label="Start new transcript"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New</span>
            </Button>
          )}

          {onOpenHistory && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenHistory}
              aria-label={`Open transcript history (${historyCount} saved)`}
              title="Transcript history"
            >
              <History className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">History</span>
              {historyCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-elevated border border-line text-[10px] font-mono-tabular text-ink-muted leading-none">
                  {historyCount}
                </span>
              )}
            </Button>
          )}

          {onOpenShortcuts && (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              onClick={onOpenShortcuts}
              aria-label="Keyboard shortcuts (?)"
              title="Keyboard shortcuts (?)"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            iconOnly
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to warm paper light mode" : "Switch to studio dark mode"}
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-accent" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-ink" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
