"use client";

import React from "react";

export interface ProgressBarProps {
  value: number;
  label?: string;
  className?: string;
}

export function ProgressBar({ value, label = "Progress", className = "" }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={`w-full h-2.5 rounded-full bg-elevated border border-line overflow-hidden p-0.5 ${className}`}
    >
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
        style={{ width: `${Math.max(clamped > 0 ? 3 : 0, clamped)}%` }}
      />
    </div>
  );
}
