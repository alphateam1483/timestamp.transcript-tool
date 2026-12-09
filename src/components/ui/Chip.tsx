"use client";

import React from "react";

export type ChipTone = "neutral" | "accent" | "ok" | "err";

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: ChipTone;
  mono?: boolean;
}

const toneClasses: Record<ChipTone, string> = {
  neutral: "bg-elevated text-ink-muted border-line",
  accent: "bg-accent-soft text-accent border-accent/30",
  ok: "bg-ok-soft text-ok border-ok/30",
  err: "bg-err-soft text-err border-err/30",
};

export function Chip({
  tone = "neutral",
  mono = false,
  className = "",
  children,
  ...rest
}: ChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium leading-tight ${
        mono ? "font-mono-tabular" : ""
      } ${toneClasses[tone]} ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
}
