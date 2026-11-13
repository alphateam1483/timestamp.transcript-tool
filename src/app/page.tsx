"use client";

import React, { useState } from "react";
import { Header } from "@/components/Header";
import { Tabs, TabType } from "@/components/Tabs";
import { SettingsPanel } from "@/components/SettingsPanel";
import { UploadTab } from "@/components/UploadTab";
import { YouTubeTab } from "@/components/YouTubeTab";
import { ProgressBar } from "@/components/ProgressBar";
import { ResultsScreen } from "@/components/ResultsScreen";
import { useWhisper } from "@/lib/useWhisper";
import { TranscriptSegment, YouTubeLanguageTrack, ModelQuality } from "@/types";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("youtube");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("auto");
  const [quality, setQuality] = useState<ModelQuality>("fast");
  const [hindiScript, setHindiScript] = useState<"devanagari" | "roman">("devanagari");

  // YouTube state
  const [isYouTubeLoading, setIsYouTubeLoading] = useState(false);
  const [youtubeLanguages, setYoutubeLanguages] = useState<YouTubeLanguageTrack[]>([]);
  const [selectedYoutubeLang, setSelectedYoutubeLang] = useState<string>("default");
  const [currentYouTubeUrl, setCurrentYouTubeUrl] = useState<string>("");

  // Result state
  const [resultsSource, setResultsSource] = useState<"upload" | "youtube" | null>(null);
  const [transcriptResult, setTranscriptResult] = useState<TranscriptSegment[] | null>(null);

  // Whisper hook for file upload
  const {
    progressState,
    segments: liveSegments,
    totalDuration,
    setTotalDuration,
    transcribeFile,
    terminateWorker
  } = useWhisper();

  const isWhisperProcessing =
    progressState.status === "loading-model" ||
    progressState.status === "extracting-audio" ||
    progressState.status === "transcribing";

  const handleFileUpload = async (file: File) => {
    try {
      setResultsSource("upload");
      const res = await transcribeFile(file, selectedLanguage, quality);
      setTranscriptResult(res);
    } catch (err) {
      console.error("Transcription failed:", err);
    }
  };

  const handleYouTubeSuccess = (
    segments: TranscriptSegment[],
    languages: YouTubeLanguageTrack[],
    selectedLang: string,
    url: string
  ) => {
    setResultsSource("youtube");
    setTranscriptResult(segments);
    setYoutubeLanguages(languages);
    setSelectedYoutubeLang(selectedLang);
    setCurrentYouTubeUrl(url);
    if (segments.length > 0) {
      setTotalDuration(segments[segments.length - 1].end);
    }
  };

  const handleYouTubeLangChange = async (langCode: string) => {
    if (!currentYouTubeUrl) return;
    setIsYouTubeLoading(true);
    try {
      const res = await fetch(
        `/api/youtube-transcript?url=${encodeURIComponent(currentYouTubeUrl)}&lang=${encodeURIComponent(langCode)}`
      );
      const data = await res.json();
      if (data.success && data.segments) {
        setTranscriptResult(data.segments);
        setSelectedYoutubeLang(langCode);
      }
    } catch (err) {
      console.error("Failed to switch YouTube language:", err);
    } finally {
      setIsYouTubeLoading(false);
    }
  };

  const handleReset = () => {
    terminateWorker();
    setTranscriptResult(null);
    setResultsSource(null);
    setYoutubeLanguages([]);
    setSelectedYoutubeLang("default");
    setCurrentYouTubeUrl("");
  };

  // Determine what segments to show in results screen
  const displaySegments = transcriptResult || (isWhisperProcessing && liveSegments.length > 0 ? liveSegments : null);

  return (
    <main className="min-h-screen flex flex-col justify-between py-6 px-3 sm:px-6">
      <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col">
        <Header />

        {!displaySegments && (
          <>
            {/* Tabs for switching between YouTube and Upload */}
            <Tabs
              activeTab={activeTab}
              onTabChange={(tab) => {
                setActiveTab(tab);
              }}
              disabled={isWhisperProcessing || isYouTubeLoading}
            />

            {/* Whisper Settings Panel is active for Upload tab */}
            {activeTab === "upload" && (
              <SettingsPanel
                selectedLanguage={selectedLanguage}
                onLanguageChange={setSelectedLanguage}
                quality={quality}
                onQualityChange={setQuality}
                hindiScript={hindiScript}
                onHindiScriptChange={setHindiScript}
                disabled={isWhisperProcessing}
              />
            )}

            {/* Active Tab View */}
            <div className="w-full flex-1">
              {activeTab === "youtube" ? (
                <YouTubeTab
                  onSuccess={handleYouTubeSuccess}
                  onSwitchToUpload={() => setActiveTab("upload")}
                  isLoading={isYouTubeLoading}
                  setIsLoading={setIsYouTubeLoading}
                />
              ) : (
                <UploadTab
                  onFileSelected={handleFileUpload}
                  isLoading={isWhisperProcessing}
                />
              )}
            </div>
          </>
        )}

        {/* Progress bar during AI model download & audio processing */}
        {isWhisperProcessing && (
          <ProgressBar
            progressState={progressState}
            onCancel={handleReset}
          />
        )}

        {/* Results Screen */}
        {displaySegments && resultsSource && (
          <ResultsScreen
            segments={displaySegments}
            totalDuration={totalDuration}
            sourceType={resultsSource}
            youtubeLanguages={youtubeLanguages}
            selectedYoutubeLang={selectedYoutubeLang}
            onYoutubeLangChange={handleYouTubeLangChange}
            originalLanguageSetting={selectedLanguage}
            onReset={handleReset}
          />
        )}
      </div>

      {/* Clean minimal footer */}
      <footer className="w-full max-w-4xl mx-auto pt-10 pb-4 text-center text-xs text-slate-500 border-t border-slate-900 mt-12">
        <p>
          Timestamp Transcript • Free, private video-to-text with timestamps. Powered by Whisper Web AI & Next.js.
        </p>
      </footer>
    </main>
  );
}
