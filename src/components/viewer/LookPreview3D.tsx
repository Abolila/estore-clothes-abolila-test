"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  PREVIEW_MS,
  takePrimaryLookPieces,
  prefersReducedMotion,
  previewProgress,
  wrapYaw,
  yawFromProgress,
} from "@/lib/preview";
import PreviewControls from "./PreviewControls";

export interface LookPiece {
  slot: string;
  name: string;
  image?: string;
  colorHex?: string;
}

interface LookPreview3DProps {
  pieces: LookPiece[];
  title: string;
  autoPlay?: boolean;
}

export default function LookPreview3D({ pieces, title, autoPlay }: LookPreview3DProps) {
  const shown = useMemo(() => takePrimaryLookPieces(pieces), [pieces]);
  const t = useTranslations("viewer");
  const mountRef = useRef<HTMLDivElement>(null);
  const api = useRef<{
    setYaw: (yaw: number) => void;
    setRunway: (on: boolean, progress: number) => void;
    dispose: () => void;
  } | null>(null);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [mode, setMode] = useState<"orbit" | "runway">("orbit");
  const [yaw, setYaw] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const raf = useRef<number | null>(null);
  const startAt = useRef(0);
  const drag = useRef<{ x: number; yaw: number } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;

    (async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
        const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
        if (disposed || !mountRef.current) return;

        const width = mount.clientWidth || 320;
        const height = mount.clientHeight || 420;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        mount.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xf4f4f4);
        const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
        camera.position.set(0, 1.15, 3.4);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.1));
        const key = new THREE.DirectionalLight(0xffffff, 0.7);
        key.position.set(2, 4, 3);
        scene.add(key);

        const floor = new THREE.Mesh(
          new THREE.CircleGeometry(1.6, 32),
          new THREE.MeshStandardMaterial({ color: 0xe5e5e5, roughness: 1 }),
        );
        floor.rotation.x = -Math.PI / 2;
        scene.add(floor);

        const runway = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1, 6),
          new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }),
        );
        runway.rotation.x = -Math.PI / 2;
        runway.position.set(0, 0.005, 1.2);
        runway.visible = false;
        scene.add(runway);

        const root = new THREE.Group();
        scene.add(root);

        const loader = new GLTFLoader();
        const gltf = await loader.loadAsync("/models/mannequin.glb");
        if (disposed) return;
        root.add(gltf.scene);

        const texLoader = new THREE.TextureLoader();
        const ring = Math.max(shown.length, 1);
        for (let i = 0; i < shown.length; i++) {
          const piece = shown[i];
          const mat = new THREE.MeshBasicMaterial({
            color: piece.colorHex || "#888888",
            transparent: true,
            side: THREE.FrontSide,
          });
          if (piece.image) {
            try {
              const tex = await texLoader.loadAsync(piece.image);
              tex.colorSpace = THREE.SRGBColorSpace;
              mat.map = tex;
              mat.color = new THREE.Color(0xffffff);
              mat.needsUpdate = true;
            } catch {
              /* keep color fallback */
            }
          }
          const card = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.82), mat);
          const angle = (i / ring) * Math.PI * 2;
          card.position.set(Math.sin(angle) * 0.95, 0.95, Math.cos(angle) * 0.95);
          card.lookAt(0, 0.95, 0);
          card.rotateY(Math.PI);
          root.add(card);
        }

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enablePan = false;
        controls.minDistance = 2.2;
        controls.maxDistance = 5;
        controls.target.set(0, 0.9, 0);
        controls.enableDamping = true;

        let frame = 0;
        const render = () => {
          if (disposed) return;
          controls.update();
          renderer.render(scene, camera);
          frame = requestAnimationFrame(render);
        };
        render();

        const onResize = () => {
          if (!mountRef.current) return;
          const w = mountRef.current.clientWidth || width;
          const h = mountRef.current.clientHeight || height;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        window.addEventListener("resize", onResize);

        api.current = {
          setYaw: (nextYaw: number) => {
            const rad = (wrapYaw(nextYaw) * Math.PI) / 180;
            camera.position.x = Math.sin(rad) * 3.4;
            camera.position.z = Math.cos(rad) * 3.4;
            camera.position.y = 1.15;
            controls.target.set(0, 0.9, 0);
            controls.update();
          },
          setRunway: (on: boolean, progress: number) => {
            runway.visible = on;
            if (on) {
              root.position.z = -2.2 + progress * 3.4;
              camera.position.set(0.9, 1.2, 3.2);
              controls.target.set(0, 0.9, root.position.z);
            } else {
              root.position.z = 0;
            }
            controls.update();
          },
          dispose: () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("resize", onResize);
            controls.dispose();
            renderer.dispose();
            renderer.domElement.remove();
          },
        };
        setReady(true);
      } catch {
        if (!disposed) setFallback(true);
      }
    })();

    return () => {
      disposed = true;
      api.current?.dispose();
      api.current = null;
    };
    // pieces identity changes every parent render; key on slot+image
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.map((p) => `${p.slot}:${p.image || ""}:${p.colorHex || ""}`).join("|")]);

  const stop = useCallback(() => {
    setPlaying(false);
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
  }, []);

  const tick = useCallback(
    (now: number) => {
      const nextElapsed = now - startAt.current;
      const progress = previewProgress(nextElapsed);
      setElapsed(Math.min(PREVIEW_MS, nextElapsed));
      if (mode === "orbit") {
        const nextYaw = yawFromProgress(progress);
        setYaw(nextYaw);
        api.current?.setYaw(nextYaw);
        api.current?.setRunway(false, 0);
      } else {
        setYaw(0);
        api.current?.setRunway(true, progress);
      }
      if (nextElapsed >= PREVIEW_MS) {
        stop();
        if (mode === "runway") api.current?.setRunway(false, 1);
        return;
      }
      raf.current = requestAnimationFrame(tick);
    },
    [mode, stop],
  );

  const play = useCallback(() => {
    if (prefersReducedMotion()) {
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

  useEffect(() => {
    if (autoPlay && ready) play();
    // play once when the dressed look is ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, ready]);

  useEffect(() => {
    if (!playing) api.current?.setYaw(yaw);
  }, [yaw, playing, ready]);

  return (
    <div className="space-y-[13px]" data-testid="look-preview-3d" data-piece-count={shown.length}>
      <div className="flex flex-wrap items-center justify-between gap-[8px]">
        <h3 className="font-display text-[21px]">{title}</h3>
        <div className="flex gap-[8px]">
          <button
            type="button"
            onClick={() => {
              stop();
              setMode("orbit");
              api.current?.setRunway(false, 0);
            }}
            className={`min-h-[44px] rounded-lg border px-[13px] text-sm ${mode === "orbit" ? "border-black bg-black text-white" : "border-gray-300"}`}
          >
            {t("orbit")}
          </button>
          <button
            type="button"
            onClick={() => {
              stop();
              setMode("runway");
            }}
            className={`min-h-[44px] rounded-lg border px-[13px] text-sm ${mode === "runway" ? "border-black bg-black text-white" : "border-gray-300"}`}
          >
            {t("runway")}
          </button>
        </div>
      </div>

      <div
        ref={mountRef}
        className="relative h-[420px] overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
        onPointerDown={(e) => {
          if (playing) stop();
          drag.current = { x: e.clientX, yaw };
        }}
        onPointerMove={(e) => {
          if (!drag.current || mode !== "orbit") return;
          const next = wrapYaw(drag.current.yaw + (e.clientX - drag.current.x) * 0.5);
          setYaw(next);
          setElapsed(PREVIEW_MS);
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        {!ready && !fallback && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-gray-600">
            {t("loading")}
          </p>
        )}
        {fallback && (
          <LookCanvasFallback pieces={shown} yaw={yaw} hint={t("webglFallback")} />
        )}
      </div>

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
          setMode("orbit");
          setYaw(next);
          setElapsed(PREVIEW_MS);
          api.current?.setRunway(false, 0);
          api.current?.setYaw(next);
        }}
      />
      <p className="text-xs text-gray-600">{t("capHint")}</p>
    </div>
  );
}

function LookCanvasFallback({
  pieces,
  yaw,
  hint,
}: {
  pieces: LookPiece[];
  yaw: number;
  hint: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = (canvas.width = canvas.clientWidth * 2);
    const h = (canvas.height = canvas.clientHeight * 2);
    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h * 0.55);
    const squash = Math.cos((yaw * Math.PI) / 180);
    ctx.scale(0.55 + Math.abs(squash) * 0.45, 1);
    ctx.fillStyle = "#bdbdbd";
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.32, 36, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-50, -h * 0.26, 100, 150);
    ctx.fillRect(-42, 20, 34, 160);
    ctx.fillRect(8, 20, 34, 160);
    ctx.restore();
    pieces.forEach((piece, i) => {
      if (!piece.image) return;
      const img = new window.Image();
      img.onload = () => {
        const y = 40 + i * 18;
        ctx.drawImage(img, w * 0.28, y, w * 0.44, h * 0.18);
      };
      img.src = piece.image;
    });
  }, [pieces, yaw]);

  return (
    <div className="absolute inset-0">
      <canvas ref={canvasRef} className="h-full w-full" />
      <p className="absolute bottom-[8px] start-[8px] rounded bg-white/90 px-[8px] py-[5px] text-xs text-gray-700">
        {hint}
      </p>
    </div>
  );
}
