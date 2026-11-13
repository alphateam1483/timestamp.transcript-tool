import React, { useState, useMemo } from "react";
import {
  Copy,
  Check,
  FileText,
  Subtitles,
  Search,
  X,
  RotateCcw,
  Languages
} from "lucide-react";
import { TranscriptSegment, YouTubeLanguageTrack } from "@/types";
import {
  formatTimestamp,
  generatePlainTextTranscript,
  generateSrtContent,
  downloadFile
} from "@/lib/formatters";
import { devanagariToCasualHinglish } from "@/lib/transliterate";

interface ResultsScreenProps {
  segments: TranscriptSegment[];
  totalDuration?: number;
  sourceType: "upload" | "youtube";
  youtubeLanguages?: YouTubeLanguageTrack[];
  selectedYoutubeLang?: string;
  onYoutubeLangChange?: (langCode: string) => void;
  originalLanguageSetting?: string;
  onReset: () => void;
}

export function ResultsScreen({
  segments,
  totalDuration,
  sourceType,
  youtubeLanguages,
  selectedYoutubeLang,
  onYoutubeLangChange,
  originalLanguageSetting,
  onReset
}: ResultsScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [hindiScriptMode, setHindiScriptMode] = useState<"devanagari" | "roman">("devanagari");

  // Determine if this transcript contains Hindi Devanagari text
  const isPlainHindi = originalLanguageSetting === "hi";

  // Check if force hours format is needed
  const forceHours =
    (totalDuration !== undefined && totalDuration >= 3600) ||
    segments.some((s) => s.end >= 3600);

  // Active processed segments (supporting script toggle for Hindi)
  const displaySegments = useMemo(() => {
    return segments.map((seg) => {
      let displayText = seg.text;
      if (isPlainHindi) {
        if (hindiScriptMode === "roman") {
          displayText = devanagariToCasualHinglish(seg.originalHindiText || seg.text);
        } else {
          displayText = seg.originalHindiText || seg.text;
        }
      }
      return {
        ...seg,
        displayText
      };
    });
  }, [segments, isPlainHindi, hindiScriptMode]);

  // Filter segments by search query
  const filteredSegments = useMemo(() => {
    if (!searchQuery.trim()) return displaySegments;
    const q = searchQuery.toLowerCase();
    return displaySegments.filter((seg) =>
      seg.displayText.toLowerCase().includes(q)
    );
  }, [displaySegments, searchQuery]);

  // Copy single line with timestamp
  const handleCopyLine = (seg: (typeof displaySegments)[0]) => {
    const timestamp = formatTimestamp(seg.start, forceHours);
    const line = `${timestamp} ${seg.displayText.trim()}`;
    navigator.clipboard.writeText(line);
    setCopiedId(seg.id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  // Copy all lines with timestamps
  const handleCopyAll = () => {
    const fullText = displaySegments
      .map((seg) => `${formatTimestamp(seg.start, forceHours)} ${seg.displayText.trim()}`)
      .join("\n");
    navigator.clipboard.writeText(fullText);
    setCopiedAll(true);
    setTimeout(() => {
      setCopiedAll(false);
    }, 2000);
  };

  // Download .txt
  const handleDownloadTxt = () => {
    const segmentsToExport: TranscriptSegment[] = displaySegments.map((s) => ({
      ...s,
      text: s.displayText
    }));
    const content = generatePlainTextTranscript(segmentsToExport, totalDuration);
    downloadFile(`transcript-${Date.now()}.txt`, content, "text/plain;charset=utf-8");
  };

  // Download .srt
  const handleDownloadSrt = () => {
    const segmentsToExport: TranscriptSegment[] = displaySegments.map((s) => ({
      ...s,
      text: s.displayText
    }));
    const content = generateSrtContent(segmentsToExport, totalDuration);
    downloadFile(`transcript-${Date.now()}.srt`, content, "application/x-subrip;charset=utf-8");
  };

  // Highlight search term in text
  const renderHighlightedText = (text: string, query: string) => {
    if (!query.trim()) return text;
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark key={i} className="bg-yellow-400 text-slate-950 font-semibold px-0.5 rounded">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-16">
      {/* Top action bar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl mb-6 space-y-4">
        {/* Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Copy all button */}
            <button
              type="button"
              onClick={handleCopyAll}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer shadow-sm border border-slate-700"
            >
              {copiedAll ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400">Copied all!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-300" />
                  <span>Copy all</span>
                </>
              )}
            </button>

            {/* Download .txt */}
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer shadow-sm border border-slate-700"
            >
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>Download .txt</span>
            </button>

            {/* Download .srt */}
            <button
              type="button"
              onClick={handleDownloadSrt}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer shadow-sm border border-slate-700"
            >
              <Subtitles className="w-4 h-4 text-violet-400" />
              <span>Download .srt</span>
            </button>
          </div>

          {/* Reset / Transcribe another */}
          <button
            type="button"
            onClick={onReset}
            className="py-2 px-3 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 text-xs sm:text-sm flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Video</span>
          </button>
        </div>

        {/* YouTube language dropdown if multiple languages exist */}
        {sourceType === "youtube" && youtubeLanguages && youtubeLanguages.length > 1 && (
          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
              <Languages className="w-3.5 h-3.5 text-red-400" />
              <span>Captions Language:</span>
            </span>
            <select
              value={selectedYoutubeLang}
              onChange={(e) => onYoutubeLangChange?.(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-xl py-1.5 px-3 text-xs sm:text-sm text-white appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-red-500"
            >
              {youtubeLanguages.map((t) => (
                <option key={t.code} value={t.code} className="bg-slate-900 text-white">
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Hindi Script switch if plain Hindi was selected */}
        {isPlainHindi && (
          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400 font-medium">
              Hindi Script Display:
            </span>
            <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setHindiScriptMode("devanagari")}
                className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                  hindiScriptMode === "devanagari"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Show in Hindi letters
              </button>
              <button
                type="button"
                onClick={() => setHindiScriptMode("roman")}
                className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                  hindiScriptMode === "roman"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Show in English letters
              </button>
            </div>
          </div>
        )}

        {/* Search Input Box */}
        <div className="relative pt-2">
          <div className="absolute inset-y-0 left-0 pl-3.5 pt-2 flex items-center pointer-events-none text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search words inside transcript..."
            className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-0 pr-3 pt-2 flex items-center text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search matches status */}
        {searchQuery.trim() && (
          <div className="text-xs text-slate-400 flex items-center justify-between px-1">
            <span>
              Found <strong className="text-white">{filteredSegments.length}</strong> matching segment{filteredSegments.length !== 1 ? "s" : ""}
            </span>
          </div>
        )}
      </div>

      {/* Transcript Segments List */}
      <div className="p-4 sm:p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs text-slate-400 font-medium">
          <span>Click any timestamp to copy that line</span>
          <span>{displaySegments.length} lines</span>
        </div>

        {filteredSegments.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            No matching words found for &quot;{searchQuery}&quot;.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredSegments.map((seg) => {
              const formattedTime = formatTimestamp(seg.start, forceHours);
              const isCopied = copiedId === seg.id;

              return (
                <div
                  key={seg.id}
                  className="py-3 px-2 sm:px-3 rounded-xl hover:bg-slate-800/40 transition-colors flex items-start gap-3 group"
                >
                  {/* Timestamp badge: Always on, clicking copies that line */}
                  <button
                    type="button"
                    onClick={() => handleCopyLine(seg)}
                    title="Click to copy line with timestamp"
                    className={`flex-shrink-0 px-2.5 py-1 rounded-lg font-mono text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isCopied
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-300 border border-indigo-500/20"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <span>{formattedTime}</span>
                    )}
                  </button>

                  {/* Transcript line text */}
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed pt-0.5 flex-1">
                    {renderHighlightedText(seg.displayText, searchQuery)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

