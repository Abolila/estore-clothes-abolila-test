"use client";

import type { ReactNode } from "react";
import { ANGLE_PRESETS, type AngleId } from "@/lib/preview";
import { cn } from "@/lib/utils";

interface PreviewControlsProps {
  playing: boolean;
  remainingMs: number;
  yaw: number;
  playLabel: string;
  replayLabel: string;
  pauseLabel: string;
  anglesLabel: string;
  angleLabels: Record<AngleId, string>;
  onPlay: () => void;
  onPause: () => void;
  onAngle: (yaw: number) => void;
  extra?: ReactNode;
}

export default function PreviewControls({
  playing,
  remainingMs,
  yaw,
  playLabel,
  replayLabel,
  pauseLabel,
  anglesLabel,
  angleLabels,
  onPlay,
  onPause,
  onAngle,
  extra,
}: PreviewControlsProps) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  return (
    <div className="space-y-[8px]">
      <div className="flex flex-wrap items-center gap-[8px]">
        <button
          type="button"
          onClick={playing ? onPause : onPlay}
          className="min-h-[44px] min-w-[44px] rounded-lg bg-black px-[13px] text-sm font-medium text-white hover:bg-gray-800"
        >
          {playing ? pauseLabel : remainingMs <= 0 ? replayLabel : playLabel}
        </button>
        <span className="text-sm text-gray-600" aria-live="polite">
          {seconds}s
        </span>
        {extra}
      </div>
      <div className="flex flex-wrap gap-[8px]" role="group" aria-label={anglesLabel}>
        {ANGLE_PRESETS.map((preset) => {
          const active = Math.abs(((yaw % 360) + 360) % 360 - preset.yaw) < 20;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onAngle(preset.yaw)}
              className={cn(
                "min-h-[44px] rounded-lg border px-[13px] text-sm",
                active ? "border-black bg-black text-white" : "border-gray-300 hover:border-black",
              )}
            >
              {angleLabels[preset.id]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
