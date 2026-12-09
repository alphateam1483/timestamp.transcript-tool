"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  clearHistory as clearStoredHistory,
  deleteHistoryEntry as deleteStoredHistoryEntry,
  HistoryEntry,
  loadHistory,
  saveHistoryEntry as saveStoredHistoryEntry,
} from "@/lib/historyStorage";

const HISTORY_EVENT = "studio-history-change";
const EMPTY_HISTORY: HistoryEntry[] = [];

let cachedRaw: string | null = null;
let cachedParsed: HistoryEntry[] = EMPTY_HISTORY;

function getClientSnapshot(): HistoryEntry[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = localStorage.getItem("tt_transcript_history_v1");
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    cachedParsed = loadHistory();
    return cachedParsed;
  } catch {
    return EMPTY_HISTORY;
  }
}

function subscribeHistory(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(HISTORY_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(HISTORY_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function emitHistoryChange() {
  cachedRaw = null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(HISTORY_EVENT));
  }
}

export function useTranscriptHistory() {
  const entries = useSyncExternalStore<HistoryEntry[]>(
    subscribeHistory,
    getClientSnapshot,
    () => EMPTY_HISTORY
  );

  const saveEntry = useCallback((entry: HistoryEntry) => {
    saveStoredHistoryEntry(entry);
    emitHistoryChange();
  }, []);

  const deleteEntry = useCallback((id: string) => {
    deleteStoredHistoryEntry(id);
    emitHistoryChange();
  }, []);

  const clearAll = useCallback(() => {
    clearStoredHistory();
    emitHistoryChange();
  }, []);

  return { entries, saveEntry, deleteEntry, clearAll };
}
