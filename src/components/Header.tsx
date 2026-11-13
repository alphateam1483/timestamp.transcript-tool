import React from "react";
import { Mic, Sparkles, ShieldCheck } from "lucide-react";

export function Header() {
  return (
    <header className="w-full max-w-4xl mx-auto pt-8 pb-6 px-4 text-center">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-4">
        <Sparkles className="w-3.5 h-3.5" />
        <span>100% Free • In-Browser AI • No Login • No Ads</span>
      </div>

      <div className="flex items-center justify-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
          <Mic className="w-5 h-5 text-white" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Timestamp <span className="text-indigo-400">Transcript</span>
        </h1>
      </div>

      <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto mb-4">
        Turn your videos and audio files into accurate text with timestamps. Fast, private, and multilingual.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Private: files never leave your computer</span>
        </div>
      </div>
    </header>
  );
}

