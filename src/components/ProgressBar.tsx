import React from "react";
import { Sparkles, Cpu } from "lucide-react";
import { ProgressState } from "@/types";

interface ProgressBarProps {
  progressState: ProgressState;
  onCancel?: () => void;
}

export function ProgressBar({ progressState, onCancel }: ProgressBarProps) {
  const { status, progress, detail, note } = progressState;

  if (status === "idle" || status === "completed") return null;

  return (
    <div className="w-full max-w-2xl mx-auto my-6 px-4">
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl relative overflow-hidden">
        {/* Glow behind progress */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              {status === "loading-model" ? (
                <Sparkles className="w-4 h-4 animate-pulse" />
              ) : (
                <Cpu className="w-4 h-4 animate-spin" />
              )}
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white capitalize">
                {status === "loading-model"
                  ? "Loading AI Model"
                  : status === "extracting-audio"
                    ? "Extracting Audio"
                    : "Transcribing Audio"}
              </h4>
              <p className="text-xs text-slate-400 truncate max-w-xs sm:max-w-md">
                {detail || "Processing..."}
              </p>
            </div>
          </div>
          <span className="text-sm font-bold text-indigo-400">
            {Math.max(0, Math.min(100, Math.round(progress)))}%
          </span>
        </div>

        {/* Progress bar track */}
        <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800/80 mb-3">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400 rounded-full transition-all duration-300 ease-out shadow-sm shadow-indigo-500/50"
            style={{ width: `${Math.max(3, Math.min(100, progress))}%` }}
          />
        </div>

        {/* First run note */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-xs text-slate-400">
          <span className="text-indigo-300/90 font-medium">
            {note || "First run downloads the AI model and may take a minute."}
          </span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-slate-500 hover:text-slate-300 transition-colors self-start sm:self-auto cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
