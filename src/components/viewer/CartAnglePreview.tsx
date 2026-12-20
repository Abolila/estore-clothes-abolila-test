"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { CartLine } from "@/lib/cart";
import {
  PREVIEW_MS,
  takePrimaryPreviewItems,
  prefersReducedMotion,
  previewProgress,
  wrapYaw,
  yawFromProgress,
  yawToFrameIndex,
} from "@/lib/preview";
import PreviewControls from "./PreviewControls";

interface CartAnglePreviewProps {
  items: CartLine[];
  locale: string;
}

interface CartFrame {
  name: string;
  images: string[];
}

export default function CartAnglePreview({ items, locale }: CartAnglePreviewProps) {
  const previewItems = useMemo(() => takePrimaryPreviewItems(items), [items]);
  const t = useTranslations("viewer");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [frames, setFrames] = useState<CartFrame[]>([]);
  const [yaw, setYaw] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [clipUrl, setClipUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const raf = useRef<number | null>(null);
  const startAt = useRef(0);
  const drag = useRef<{ x: number; yaw: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next: CartFrame[] = [];
      for (const item of previewItems) {
        let images = item.image ? [item.image] : [];
        try {
          const res = await fetch(
            `/api/products/slug/${encodeURIComponent(item.productSlug)}?locale=${encodeURIComponent(locale)}`,
          );
          if (res.ok) {
            const data = await res.json();
            const urls = (data.images || []).map((img: { url: string }) => img.url).filter(Boolean);
            if (urls.length) images = urls;
          }
        } catch {
          /* keep cart thumbnail */
        }
        next.push({ name: item.name, images });
      }
      if (!cancelled) setFrames(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [previewItems, locale]);

  const draw = useCallback(
    (nextYaw: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#e5e5e5";
      ctx.fillRect(0, h * 0.78, w, h * 0.22);

      const count = Math.max(frames.length, 1);
      frames.forEach((frame, i) => {
        const angle = wrapYaw(nextYaw + (360 / count) * i);
        const rad = (angle * Math.PI) / 180;
        const depth = (Math.cos(rad) + 1) / 2;
        const x = w / 2 + Math.sin(rad) * w * 0.28;
        const scale = 0.42 + depth * 0.38;
        const cardW = w * 0.28 * scale;
        const cardH = h * 0.52 * scale;
        const y = h * 0.42 - cardH / 2 + (1 - depth) * 18;
        const srcs = frame.images;
        const src = srcs[yawToFrameIndex(angle, srcs.length)] || srcs[0];
        const img = src ? imagesRef.current.get(src) : undefined;
        ctx.save();
        ctx.globalAlpha = 0.35 + depth * 0.65;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x - cardW / 2, y, cardW, cardH);
        if (img && img.complete && img.naturalWidth) {
          const boxW = cardW - 8;
          const boxH = cardH - 28;
          const scale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(x - cardW / 2 + 4, y + 4, boxW, boxH);
          ctx.clip();
          ctx.drawImage(img, x - dw / 2, y + 4 + (boxH - dh) / 2, dw, dh);
          ctx.restore();
        }
        ctx.fillStyle = "#111111";
        ctx.font = "18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(frame.name.slice(0, 22), x, y + cardH - 10, cardW - 12);
        ctx.restore();
      });
    },
    [frames],
  );

  useEffect(() => {
    const urls = frames.flatMap((f) => f.images);
    urls.forEach((url) => {
      if (imagesRef.current.has(url)) return;
      const img = new window.Image();
      img.onload = () => draw(yaw);
      img.src = url;
      imagesRef.current.set(url, img);
    });
  }, [frames, draw, yaw]);

  useEffect(() => {
    draw(yaw);
  }, [draw, yaw, frames]);

  const stop = useCallback(() => {
    setPlaying(false);
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);

  const stopRecorder = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    recorderRef.current = null;
  }, []);

  const tick = useCallback(
    (now: number) => {
      const nextElapsed = now - startAt.current;
      if (nextElapsed >= PREVIEW_MS) {
        setElapsed(PREVIEW_MS);
        setYaw(0);
        draw(0);
        stop();
        stopRecorder();
        return;
      }
      const nextYaw = yawFromProgress(previewProgress(nextElapsed));
      setElapsed(nextElapsed);
      setYaw(nextYaw);
      draw(nextYaw);
      raf.current = requestAnimationFrame(tick);
    },
    [draw, stop, stopRecorder],
  );

  const play = useCallback(() => {
    if (prefersReducedMotion()) {
      setElapsed(PREVIEW_MS);
      return;
    }
    stop();
    stopRecorder();
    setElapsed(0);
    setPlaying(true);
    startAt.current = performance.now();
    draw(0);
    const canvas = canvasRef.current;
    if (canvas && typeof MediaRecorder !== "undefined" && canvas.captureStream) {
      try {
        chunksRef.current = [];
        const stream = canvas.captureStream(12);
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
          ? "video/webm;codecs=vp8"
          : "video/webm";
        const rec = new MediaRecorder(stream, { mimeType: mime });
        rec.ondataavailable = (ev) => {
          if (ev.data.size) chunksRef.current.push(ev.data);
        };
        rec.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || "video/webm" });
          setClipUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
        };
        recorderRef.current = rec;
        rec.start(200);
      } catch {
        recorderRef.current = null;
      }
    }
    raf.current = requestAnimationFrame(tick);
  }, [stop, stopRecorder, tick]);

  useEffect(
    () => () => {
      stop();
      stopRecorder();
    },
    [stop, stopRecorder],
  );
  useEffect(
    () => () => {
      if (clipUrl) URL.revokeObjectURL(clipUrl);
    },
    [clipUrl],
  );

  if (previewItems.length === 0) return null;

  return (
    <section className="mb-[21px] rounded-xl border border-gray-200 bg-white p-[13px]" data-testid="cart-angle-preview" data-piece-count={previewItems.length}>
      <h2 className="mb-[8px] font-display text-[21px]">{t("cartGif")}</h2>
      <p className="mb-[13px] text-sm text-gray-600">{t("cartHint")}</p>
      <canvas
        ref={canvasRef}
        width={640}
        height={400}
        className="h-auto w-full cursor-grab rounded-lg bg-gray-50"
        onPointerDown={(e) => {
          stop();
          drag.current = { x: e.clientX, yaw };
          (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const next = wrapYaw(drag.current.yaw + (e.clientX - drag.current.x) * 0.6);
          setYaw(next);
          setElapsed(PREVIEW_MS);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      />
      <div className="mt-[13px]">
        <PreviewControls
          playing={playing}
          remainingMs={PREVIEW_MS - elapsed}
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
      {clipUrl && (
        <div className="mt-[13px] space-y-[8px]">
          <p className="text-xs text-gray-600">{t("gifReady")}</p>
          <video
            className="w-full rounded-lg border border-gray-200 bg-gray-100"
            src={clipUrl}
            controls
            playsInline
            muted
            data-testid="cart-preview-clip"
          />
        </div>
      )}
    </section>
  );
}
