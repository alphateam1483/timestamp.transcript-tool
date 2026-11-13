import React from "react";
import { ALL_WHISPER_LANGUAGES, isLowAccuracyLanguage } from "@/lib/languages";
import { ModelQuality } from "@/types";
import { AlertTriangle, Info, Languages, Zap, Sparkles } from "lucide-react";

interface SettingsPanelProps {
  selectedLanguage: string;
  onLanguageChange: (language: string) => void;
  quality: ModelQuality;
  onQualityChange: (quality: ModelQuality) => void;
  hindiScript: "devanagari" | "roman";
  onHindiScriptChange: (script: "devanagari" | "roman") => void;
  disabled?: boolean;
}

export function SettingsPanel({
  selectedLanguage,
  onLanguageChange,
  quality,
  onQualityChange,
  hindiScript,
  onHindiScriptChange,
  disabled
}: SettingsPanelProps) {
  const isHinglish = selectedLanguage === "hinglish";
  const isPlainHindi = selectedLanguage === "hi";
  const isLowAccuracy = isLowAccuracyLanguage(selectedLanguage);

  const handleLanguageSelect = (newLang: string) => {
    onLanguageChange(newLang);

    // Rule: Default to "Accurate" for Hindi, Hinglish and all non-English languages
    if (newLang !== "en" && newLang !== "auto") {
      onQualityChange("accurate");
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto mb-6 p-4 sm:p-5 bg-slate-900/60 border border-slate-800 rounded-2xl backdrop-blur-sm space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Language Dropdown */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Languages className="w-3.5 h-3.5 text-indigo-400" />
            <span>Spoken Language</span>
          </label>
          <div className="relative">
            <select
              value={selectedLanguage}
              disabled={disabled}
              onChange={(e) => handleLanguageSelect(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 hover:border-slate-600 focus:border-indigo-500 rounded-xl py-2.5 px-3 text-sm text-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50"
            >
              {ALL_WHISPER_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-slate-900 text-white">
                  {lang.name}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
              <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Fast vs Accurate Quality Choice */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI Model Quality</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onQualityChange("fast")}
              className={`py-2 px-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                quality === "fast"
                  ? "bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-sm"
                  : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Fast (Base)</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onQualityChange("accurate")}
              className={`py-2 px-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                quality === "accurate"
                  ? "bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-sm"
                  : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Accurate (Small)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Plain Hindi Script Switch: "Show in Hindi letters / Show in English letters" */}
      {isPlainHindi && (
        <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs text-slate-300 font-medium">
            Script Display:
          </span>
          <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onHindiScriptChange("devanagari")}
              className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                hindiScript === "devanagari"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Show in Hindi letters
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onHindiScriptChange("roman")}
              className={`px-3 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                hindiScript === "roman"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Show in English letters
            </button>
          </div>
        </div>
      )}

      {/* Hinglish note */}
      {isHinglish && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
          <span>Mixed-language audio is hard for AI. Please check the result.</span>
        </div>
      )}

      {/* Low-accuracy language warning */}
      {isLowAccuracy && !isHinglish && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
          <span>Accuracy for this language may be low. Please check the result.</span>
        </div>
      )}
    </div>
  );
}

