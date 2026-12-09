"use client";

import React from "react";
import { CheckCircle2, AlertCircle, Info, RotateCcw, X } from "lucide-react";

export interface ToastItem {
  id: string;
  message: string;
  tone?: "ok" | "err" | "info";
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const tone = toast.tone || "ok";
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto animate-studio-fade flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-elevated border border-line-strong shadow-xl text-sm text-ink"
          >
            {tone === "ok" && (
              <CheckCircle2 className="w-4 h-4 text-ok shrink-0" aria-hidden="true" />
            )}
            {tone === "err" && (
              <AlertCircle className="w-4 h-4 text-err shrink-0" aria-hidden="true" />
            )}
            {tone === "info" && (
              <Info className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            )}

            <span className="flex-1 text-xs sm:text-sm font-medium leading-snug">
              {toast.message}
            </span>

            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  onDismiss(toast.id);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-accent-soft text-accent hover:bg-accent hover:text-accent-ink text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{toast.actionLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
