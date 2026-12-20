"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";

type VisualProduct = {
  id: string;
  slug: string;
  price: number;
  comparePrice?: number | null;
  translations: { name: string; description?: string | null }[];
  images: { url: string; alt?: string | null }[];
  variants: {
    id?: string;
    stock: number;
    color?: string | null;
    colorHex?: string | null;
    size?: string | null;
  }[];
};

interface VisualSearchPanelProps {
  locale: string;
  autoFocus?: boolean;
}

export default function VisualSearchPanel({ locale, autoFocus = false }: VisualSearchPanelProps) {
  const t = useTranslations("search");
  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [products, setProducts] = useState<VisualProduct[]>([]);
  const [searched, setSearched] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    fetch("/api/search/visual")
      .then((res) => res.json())
      .then((data) => setReady(Boolean(data.modelPresent)))
      .catch(() => setReady(false));
  }, []);

  useEffect(() => {
    if (!autoFocus) return;
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [autoFocus]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const runSearch = async (file: File) => {
    setBusy(true);
    setError(null);
    setSearched(false);
    setProducts([]);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("locale", locale);
      const res = await fetch("/api/search/visual", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data.error === "string" ? data.error : t("photoError"));
      }
      setProducts(Array.isArray(data.products) ? data.products : []);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("photoError"));
    } finally {
      setBusy(false);
    }
  };

  const onFile = (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (file) void runSearch(file);
  };

  const openCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      cameraRef.current?.click();
    }
  };

  const captureFrame = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    stopCamera();
    if (blob) {
      await runSearch(new File([blob], "camera.jpg", { type: "image/jpeg" }));
    }
  };

  const clearPhoto = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setProducts([]);
    setSearched(false);
    setError(null);
  };

  return (
    <section
      ref={panelRef}
      className="mx-auto mt-8 w-full max-w-5xl rounded-2xl border border-gray-200 bg-gray-50 p-4 text-start md:p-6"
      aria-labelledby="visual-search-title"
    >
      <h2 id="visual-search-title" className="font-display text-xl text-black md:text-2xl">
        {t("photoTitle")}
      </h2>
      <p className="mt-2 text-sm text-gray-600">{t("photoHint")}</p>

      {ready === false && (
        <p className="mt-3 text-sm text-gray-700" role="status">
          {t("photoUnavailable")}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={() => uploadRef.current?.click()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          {t("photoUpload")}
        </button>
        <button
          type="button"
          onClick={() => void openCamera()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-black px-4 py-2 text-sm font-medium text-black hover:bg-white"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          {t("photoCamera")}
        </button>
        {preview && (
          <button
            type="button"
            onClick={clearPhoto}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm text-gray-700 hover:bg-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            {t("photoClear")}
          </button>
        )}
      </div>

      <input
        ref={uploadRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        className="sr-only"
        onChange={(e) => {
          onFile(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          onFile(e.target.files);
          e.target.value = "";
        }}
      />

      {preview && (
        <div className="mt-4 flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt={t("photoPreview")}
            className="h-24 w-24 rounded-lg object-cover"
          />
          {busy && (
            <p className="flex items-center gap-2 text-sm text-gray-700">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {t("photoSearching")}
            </p>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {searched && (
        <div className="mt-6">
          <h3 className="mb-4 text-lg font-medium text-black">{t("photoResults")}</h3>
          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  locale={locale}
                  animationDelay={index * 30}
                />
              ))}
            </div>
          ) : (
            <p className="text-gray-600">{t("photoNone")}</p>
          )}
        </div>
      )}

      {cameraOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-4 text-start">
            <video ref={videoRef} className="aspect-[3/4] w-full rounded-lg bg-black object-cover" playsInline muted />
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void captureFrame()}
                className="min-h-11 flex-1 rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
              >
                {t("photoCapture")}
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="min-h-11 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm"
              >
                {t("photoCancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
