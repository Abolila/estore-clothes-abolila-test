"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  PREVIEW_MS,
  prefersReducedMotion,
  previewProgress,
  wrapYaw,
  yawFromProgress,
  yawToFrameIndex,
} from "@/lib/preview";
import PreviewControls from "./PreviewControls";

interface PhotoTurntableProps {
  images: { url: string; alt?: string | null }[];
  productName: string;
  compact?: boolean;
}

export default function PhotoTurntable({ images, productName, compact }: PhotoTurntableProps) {
  const t = useTranslations("viewer");
  const frames = images.filter((img) => img.url);
  const [yaw, setYaw] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  const raf = useRef<number | null>(null);
  const startAt = useRef(0);

  const stop = useCallback(() => {
    setPlaying(false);
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);

  const tick = useCallback(
    (now: number) => {
      const nextElapsed = now - startAt.current;
      if (nextElapsed >= PREVIEW_MS) {
        setElapsed(PREVIEW_MS);
        setYaw(0);
        stop();
        return;
      }
      setElapsed(nextElapsed);
      setYaw(yawFromProgress(previewProgress(nextElapsed)));
      raf.current = requestAnimationFrame(tick);
    },
    [stop],
  );

  const play = useCallback(() => {
    if (prefersReducedMotion()) {
      setYaw(0);
      setElapsed(PREVIEW_MS);
      return;
    }
    stop();
    setElapsed(0);
    setPlaying(true);
    startAt.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [stop, tick]);

  useEffect(() => () => stop(), [stop]);

  if (frames.length === 0) {
    return (
      <div className="flex aspect-[3/4] items-center justify-center rounded-xl bg-gray-100 text-gray-600">
        {t("noImage")}
      </div>
    );
  }

  const frame = frames[yawToFrameIndex(yaw, frames.length)];
  const tilt = Math.sin((wrapYaw(yaw) * Math.PI) / 180) * 18;
  const remaining = playing ? PREVIEW_MS - elapsed : PREVIEW_MS - elapsed;

  return (
    <div className="space-y-[13px]" data-testid="photo-turntable">
      <div
        className={`relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50 ${compact ? "aspect-square" : "aspect-[3/4]"}`}
        style={{ perspective: "900px" }}
        onPointerDown={(e) => {
          stop();
          drag.current = { x: e.clientX, yaw };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x;
          setYaw(wrapYaw(drag.current.yaw + dx * 0.6));
          setElapsed(PREVIEW_MS);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <div
          className="absolute inset-0 transition-transform duration-150"
          style={{ transform: `rotateY(${tilt}deg)` }}
        >
          <Image
            src={frame.url}
            alt={frame.alt || productName}
            fill
            className="object-cover"
            sizes={compact ? "240px" : "(max-width: 768px) 100vw, 50vw"}
            draggable={false}
          />
        </div>
        <p className="absolute bottom-[8px] start-[8px] rounded-lg bg-white/90 px-[8px] py-[5px] text-xs text-gray-700">
          {t("dragHint")}
        </p>
      </div>
      <PreviewControls
        playing={playing}
        remainingMs={remaining}
        yaw={yaw}
        playLabel={t("play")}
        replayLabel={t("replay")}
        pauseLabel={t("pause")}
        anglesLabel={t("angles")}
        angleLabels={{
          front: t("front"),
          threeQuarter: t("threeQuarter"),
          side: t("side"),
          back: t("back"),
        }}
        onPlay={play}
        onPause={stop}
        onAngle={(next) => {
          stop();
          setYaw(next);
          setElapsed(PREVIEW_MS);
        }}
      />
    </div>
  );
}
