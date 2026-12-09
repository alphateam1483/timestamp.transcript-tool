"use client";

import React from "react";

export interface WaveformProps {
  active?: boolean;
  bars?: number;
  variant?: "bars" | "line";
  className?: string;
}

const BAR_HEIGHTS = [0.45, 0.85, 0.6, 1, 0.55, 0.9, 0.4, 0.75, 0.95, 0.5, 0.8, 0.65];

export function Waveform({
  active = true,
  bars = 9,
  variant = "bars",
  className = "",
}: WaveformProps) {
  if (variant === "line") {
    return (
      <div
        aria-hidden="true"
        className={`relative h-[2px] w-full overflow-hidden rounded-full bg-line ${className}`}
      >
        <div
          className={`h-full w-1/2 rounded-full bg-accent transition-opacity duration-200 ${
            active ? "opacity-100 animate-pulse" : "opacity-35"
          }`}
          style={{
            width: active ? "100%" : "24%",
            backgroundImage: active
              ? "linear-gradient(90deg, transparent 0%, var(--accent) 40%, var(--accent-hover) 50%, var(--accent) 60%, transparent 100%)"
              : undefined,
            backgroundSize: "200% 100%",
            animation: active ? "studio-pulse-line 1.6s linear infinite" : undefined,
          }}
        />
      </div>
    );
  }

  const count = Math.max(3, Math.min(bars, 24));

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end gap-[2.5px] h-4 ${className}`}
    >
      {Array.from({ length: count }).map((_, i) => {
        const baseHeight = BAR_HEIGHTS[i % BAR_HEIGHTS.length];
        const delayMs = (i * 95) % 700;
        return (
          <span
            key={i}
            className={`w-[2px] rounded-full transition-colors duration-200 ${
              active ? "bg-accent animate-studio-eq" : "bg-ink-subtle/60"
            }`}
            style={{
              height: `${Math.round(baseHeight * 100)}%`,
              animationDelay: active ? `${delayMs}ms` : undefined,
              transform: active ? undefined : "scaleY(0.45)",
            }}
          />
        );
      })}
    </span>
  );
}
