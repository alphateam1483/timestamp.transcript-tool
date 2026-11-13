import React from "react";
import { UploadCloud } from "lucide-react";
import { YouTubeIcon } from "@/components/YouTubeIcon";

export type TabType = "youtube" | "upload";

interface TabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  disabled?: boolean;
}

export function Tabs({ activeTab, onTabChange, disabled }: TabsProps) {
  return (
    <div className="w-full max-w-2xl mx-auto mb-6 px-4">
      <div className="grid grid-cols-2 p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-inner backdrop-blur-md">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onTabChange("youtube")}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm sm:text-base font-semibold transition-all duration-200 cursor-pointer ${
            activeTab === "youtube"
              ? "bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <YouTubeIcon className="w-5 h-5 text-white" />
          <span>YouTube link</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onTabChange("upload")}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm sm:text-base font-semibold transition-all duration-200 cursor-pointer ${
            activeTab === "upload"
              ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <UploadCloud className="w-5 h-5" />
          <span>Upload file</span>
        </button>
      </div>
    </div>
  );
}
