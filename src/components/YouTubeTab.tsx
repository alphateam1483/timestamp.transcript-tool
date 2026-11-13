import React, { useState } from "react";
import { Search, AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { YouTubeIcon } from "@/components/YouTubeIcon";
import { YouTubeLanguageTrack, TranscriptSegment } from "@/types";

interface YouTubeTabProps {
  onSuccess: (segments: TranscriptSegment[], languages: YouTubeLanguageTrack[], selectedLang: string, url: string) => void;
  onSwitchToUpload: () => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
}

export function YouTubeTab({ onSuccess, onSwitchToUpload, isLoading, setIsLoading }: YouTubeTabProps) {
  const [url, setUrl] = useState("");
  const [errorType, setErrorType] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFetch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanUrl = url.trim();
    if (!cleanUrl) return;

    setErrorType(null);
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/youtube-transcript?url=${encodeURIComponent(cleanUrl)}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.error === "NO_CAPTIONS") {
          setErrorType("NO_CAPTIONS");
          setErrorMessage("This video has no captions. Try downloading it and using the Upload tab instead.");
        } else {
          setErrorType("ERROR");
          setErrorMessage(data.message || "Failed to fetch YouTube captions. Please check the link.");
        }
        return;
      }

      onSuccess(data.segments, data.languages || [], data.selectedLanguage || "default", cleanUrl);
    } catch (err: unknown) {
      console.error(err);
      setErrorType("ERROR");
      setErrorMessage("Network error connecting to YouTube transcript service.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4">
      <form onSubmit={handleFetch} className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-red-500">
            <YouTubeIcon className="w-5 h-5 text-red-500" />
          </div>
          <input
            type="text"
            value={url}
            disabled={isLoading}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste YouTube link (e.g. https://www.youtube.com/watch?v=...)"
            className="w-full pl-12 pr-4 py-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 focus:border-red-500 text-white placeholder-slate-500 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all shadow-inner disabled:opacity-50"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !url.trim()}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-semibold text-sm sm:text-base shadow-lg shadow-red-600/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Fetching Captions...</span>
            </>
          ) : (
            <>
              <Search className="w-5 h-5" />
              <span>Fetch Captions</span>
            </>
          )}
        </button>
      </form>

      {/* No Captions Fallback Banner */}
      {errorType === "NO_CAPTIONS" && (
        <div className="mt-6 p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-3">
              <p className="text-sm font-medium">
                This video has no captions. Try downloading it and using the Upload tab instead.
              </p>
              <button
                type="button"
                onClick={onSwitchToUpload}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-semibold text-xs sm:text-sm hover:bg-amber-400 transition-colors cursor-pointer shadow-sm"
              >
                <span>Switch to Upload tab</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* General Error Banner */}
      {errorType === "ERROR" && errorMessage && (
        <div className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="mt-6 text-center">
        <p className="text-xs text-slate-500">
          Supports standard YouTube video links, youtu.be short links, and YouTube Shorts.
        </p>
      </div>
    </div>
  );
}
