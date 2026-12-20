"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { takePrimaryLookPieces } from "@/lib/preview";
import type { LookPiece } from "./LookPreview3D";

const LookPreview3D = dynamic(() => import("./LookPreview3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-600">
      …
    </div>
  ),
});

export default function LookPreviewLoader({
  pieces,
  title,
  autoPlay,
}: {
  pieces: LookPiece[];
  title: string;
  autoPlay?: boolean;
}) {
  const shown = useMemo(() => takePrimaryLookPieces(pieces), [pieces]);
  return <LookPreview3D pieces={shown} title={title} autoPlay={autoPlay} />;
}
