"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Pause, Play, RotateCcw, RotateCw, Disc3, Film } from "lucide-react";
import { Button, Card, Chip, Waveform } from "@/components/ui";
import { formatTimestamp } from "@/lib/formatters";

export interface MediaPlayerHandle {
  seekTo: (seconds: number) => void;
  togglePlayPause: () => void;
  seekBy: (deltaSeconds: number) => void;
}

interface MediaPlayerProps {
  sourceType: "upload" | "youtube";
  youtubeVideoId?: string | null;
  mediaObjectUrl?: string | null;
  isVideoFile?: boolean;
  title?: string;
  totalDuration?: number;
  currentTime: number;
  isPlaying: boolean;
  onTimeUpdate: (seconds: number) => void;
  onPlayStateChange: (playing: boolean) => void;
  onDurationDetected?: (seconds: number) => void;
}

export const MediaPlayer = forwardRef<MediaPlayerHandle, MediaPlayerProps>(
  function MediaPlayer(
    {
      sourceType,
      youtubeVideoId,
      mediaObjectUrl,
      isVideoFile = false,
      title,
      totalDuration,
      currentTime,
      isPlaying,
      onTimeUpdate,
      onPlayStateChange,
      onDurationDetected,
    },
    ref
  ) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const mediaElRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
    const [ytReady, setYtReady] = useState(false);
    const isPlayingRef = useRef(isPlaying);
    const currentTimeRef = useRef(currentTime);

    useEffect(() => {
      isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    useEffect(() => {
      currentTimeRef.current = currentTime;
    }, [currentTime]);

    const sendYtCommand = useCallback((func: string, args: unknown[] = []) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(
        JSON.stringify({
          event: "command",
          func,
          args,
        }),
        "*"
      );
    }, []);

    // Listen to YouTube IFrame API messages
    useEffect(() => {
      if (sourceType !== "youtube" || !youtubeVideoId) return;

      const handleMessage = (event: MessageEvent) => {
        if (
          typeof event.origin !== "string" ||
          (!event.origin.includes("youtube.com") &&
            !event.origin.includes("youtube-nocookie.com"))
        ) {
          return;
        }
        try {
          const data =
            typeof event.data === "string" ? JSON.parse(event.data) : event.data;
          if (!data || typeof data !== "object") return;

          if (data.event === "onReady") {
            setYtReady(true);
          } else if (data.event === "infoDelivery" && data.info) {
            if (typeof data.info.currentTime === "number") {
              onTimeUpdate(data.info.currentTime);
            }
            if (typeof data.info.duration === "number" && data.info.duration > 0) {
              onDurationDetected?.(data.info.duration);
            }
            if (typeof data.info.playerState === "number") {
              // 1 = playing, 2 = paused, 0 = ended
              if (data.info.playerState === 1) {
                onPlayStateChange(true);
              } else if (
                data.info.playerState === 2 ||
                data.info.playerState === 0
              ) {
                onPlayStateChange(false);
              }
            }
          }
        } catch {
          // Ignore malformed postMessage payloads
        }
      };

      window.addEventListener("message", handleMessage);
      return () => window.removeEventListener("message", handleMessage);
    }, [sourceType, youtubeVideoId, onTimeUpdate, onPlayStateChange, onDurationDetected]);

    const seekTo = useCallback(
      (seconds: number) => {
        const target = Math.max(0, seconds);
        onTimeUpdate(target);

        if (sourceType === "youtube" && youtubeVideoId) {
          sendYtCommand("seekTo", [target, true]);
          sendYtCommand("playVideo", []);
          onPlayStateChange(true);
        } else if (mediaElRef.current) {
          mediaElRef.current.currentTime = target;
          void mediaElRef.current.play().catch(() => {});
        }
      },
      [sourceType, youtubeVideoId, sendYtCommand, onTimeUpdate, onPlayStateChange]
    );

    const togglePlayPause = useCallback(() => {
      if (sourceType === "youtube" && youtubeVideoId) {
        if (isPlayingRef.current) {
          sendYtCommand("pauseVideo");
          onPlayStateChange(false);
        } else {
          sendYtCommand("playVideo");
          onPlayStateChange(true);
        }
      } else if (mediaElRef.current) {
        if (mediaElRef.current.paused) {
          void mediaElRef.current.play().catch(() => {});
        } else {
          mediaElRef.current.pause();
        }
      }
    }, [sourceType, youtubeVideoId, sendYtCommand, onPlayStateChange]);

    const seekBy = useCallback(
      (deltaSeconds: number) => {
        const nextTime = Math.max(0, currentTimeRef.current + deltaSeconds);
        onTimeUpdate(nextTime);
        if (sourceType === "youtube" && youtubeVideoId) {
          sendYtCommand("seekTo", [nextTime, true]);
        } else if (mediaElRef.current) {
          mediaElRef.current.currentTime = nextTime;
        }
      },
      [sourceType, youtubeVideoId, sendYtCommand, onTimeUpdate]
    );

    useImperativeHandle(
      ref,
      () => ({
        seekTo,
        togglePlayPause,
        seekBy,
      }),
      [seekTo, togglePlayPause, seekBy]
    );

    const handleIframeLoad = () => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
      setYtReady(true);
    };

    const forceHours = (totalDuration ?? 0) >= 3600;

    return (
      <Card padding="none" className="overflow-hidden border-line-strong shadow-xl">
        {/* Media Viewport */}
        {sourceType === "youtube" && youtubeVideoId ? (
          <div className="relative w-full aspect-video bg-black">
            <iframe
              ref={iframeRef}
              src={`https://www.youtube.com/embed/${youtubeVideoId}?enablejsapi=1&rel=0&modestbranding=1`}
              title={title || "YouTube video player"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              onLoad={handleIframeLoad}
              className="w-full h-full border-0"
            />
          </div>
        ) : mediaObjectUrl ? (
          isVideoFile ? (
            <div className="relative w-full bg-black">
              <video
                ref={(el) => {
                  mediaElRef.current = el;
                }}
                src={mediaObjectUrl}
                controls
                playsInline
                onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
                onPlay={() => onPlayStateChange(true)}
                onPause={() => onPlayStateChange(false)}
                onEnded={() => onPlayStateChange(false)}
                onLoadedMetadata={(e) => {
                  if (Number.isFinite(e.currentTarget.duration)) {
                    onDurationDetected?.(e.currentTarget.duration);
                  }
                }}
                className="w-full max-h-64 sm:max-h-72 object-contain mx-auto"
              />
            </div>
          ) : (
            <div className="p-4 sm:p-5 bg-elevated/70 border-b border-line space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-accent-soft border border-accent/30 flex items-center justify-center text-accent shrink-0">
                    <Disc3
                      className={`w-4 h-4 ${isPlaying ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono-tabular uppercase tracking-wider text-ink-muted">
                      Audio Deck
                    </p>
                    <p className="text-sm font-semibold text-ink truncate">
                      {title || "Local Audio"}
                    </p>
                  </div>
                </div>
                <Waveform active={isPlaying} bars={9} className="h-4 shrink-0" />
              </div>

              <audio
                ref={(el) => {
                  mediaElRef.current = el;
                }}
                src={mediaObjectUrl}
                controls
                onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
                onPlay={() => onPlayStateChange(true)}
                onPause={() => onPlayStateChange(false)}
                onEnded={() => onPlayStateChange(false)}
                onLoadedMetadata={(e) => {
                  if (Number.isFinite(e.currentTarget.duration)) {
                    onDurationDetected?.(e.currentTarget.duration);
                  }
                }}
                className="w-full h-10"
              />
            </div>
          )
        ) : (
          <div className="p-5 bg-elevated/50 border-b border-line flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface border border-line flex items-center justify-center text-ink-muted shrink-0">
              <Film className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink truncate">
                {title || "Saved Transcript"}
              </p>
              <p className="text-xs text-ink-muted">
                Restored from history · local media file is not cached in storage.
              </p>
            </div>
          </div>
        )}

        {/* Studio Transport Bar */}
        <div className="px-3.5 py-2.5 bg-surface flex items-center justify-between gap-2 border-t border-line">
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="xs"
              iconOnly
              disabled={sourceType === "upload" && !mediaObjectUrl}
              onClick={() => seekBy(-5)}
              aria-label="Rewind 5 seconds (J)"
              title="Rewind 5s (J)"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>

            <Button
              variant="primary"
              size="xs"
              disabled={
                (sourceType === "upload" && !mediaObjectUrl) ||
                (sourceType === "youtube" && !ytReady && !youtubeVideoId)
              }
              onClick={togglePlayPause}
              aria-label={isPlaying ? "Pause (Space)" : "Play (Space)"}
              title={isPlaying ? "Pause (Space)" : "Play (Space)"}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              )}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </Button>

            <Button
              variant="secondary"
              size="xs"
              iconOnly
              disabled={sourceType === "upload" && !mediaObjectUrl}
              onClick={() => seekBy(5)}
              aria-label="Forward 5 seconds (L)"
              title="Forward 5s (L)"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Chip tone={isPlaying ? "accent" : "neutral"} mono>
              <span>{formatTimestamp(currentTime, forceHours)}</span>
              {totalDuration ? (
                <span className="opacity-65">
                  / {formatTimestamp(totalDuration, forceHours)}
                </span>
              ) : null}
            </Chip>
          </div>
        </div>
      </Card>
    );
  }
);
