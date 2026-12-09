"use client";

import React from "react";
import { Modal } from "@/components/ui";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; description: string; scope: string }> = [
  { keys: ["Space"], description: "Play or pause media", scope: "Workspace" },
  { keys: ["J"], description: "Rewind 5 seconds", scope: "Workspace" },
  { keys: ["L"], description: "Forward 5 seconds", scope: "Workspace" },
  { keys: ["/"], description: "Focus transcript search", scope: "Workspace" },
  {
    keys: ["Cmd / Ctrl", "C"],
    description: "Copy selected line with its timestamp",
    scope: "Workspace",
  },
  { keys: ["Double-click"], description: "Edit a transcript line inline", scope: "Line text" },
  { keys: ["Enter"], description: "Next search match / save line edit", scope: "Search / Edit" },
  { keys: ["?"], description: "Toggle this shortcuts guide", scope: "Global" },
  { keys: ["Esc"], description: "Close modal or cancel inline edit", scope: "Global" },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Studio Keyboard Shortcuts"
      description="Navigate, scrub, search, and edit without leaving your keyboard."
    >
      <div className="divide-y divide-line">
        {SHORTCUTS.map((item) => (
          <div
            key={item.description}
            className="py-2.5 flex items-center justify-between gap-4"
          >
            <div>
              <p className="text-sm font-medium text-ink">{item.description}</p>
              <p className="text-[11px] font-mono-tabular text-ink-muted">
                {item.scope}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {item.keys.map((keyLabel) => (
                <kbd
                  key={keyLabel}
                  className="px-2 py-1 rounded-md bg-elevated border border-line-strong font-mono-tabular text-xs font-semibold text-ink shadow-xs"
                >
                  {keyLabel}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
