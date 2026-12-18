"use client";

import { useEffect, useState } from "react";

type Parts = { days: number; hours: number; minutes: number; seconds: number };

function calc(targetIso: string): Parts | null {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function OfferCountdown({
  endsAt,
  labels,
}: {
  endsAt: string;
  labels: { days: string; hours: string; minutes: string; seconds: string };
}) {
  // null until mount — avoids SSR/client clock hydration mismatch (React #418)
  const [parts, setParts] = useState<Parts | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    setParts(calc(endsAt));
    const id = window.setInterval(() => setParts(calc(endsAt)), 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  if (!ready) {
    return (
      <div
        className="flex flex-wrap gap-[8px]"
        aria-hidden="true"
        style={{ minHeight: 55 }}
      />
    );
  }

  if (!parts) return null;

  const units: Array<{ key: keyof Parts; label: string }> = [
    { key: "days", label: labels.days },
    { key: "hours", label: labels.hours },
    { key: "minutes", label: labels.minutes },
    { key: "seconds", label: labels.seconds },
  ];

  return (
    <div className="flex flex-wrap gap-[8px]" aria-live="polite">
      {units.map(({ key, label }) => (
        <div
          key={key}
          className="min-w-[55px] rounded-phi bg-white/10 px-[13px] py-[8px] text-center backdrop-blur-sm"
        >
          <div className="font-mono text-xl font-bold tabular-nums md:text-2xl">
            {String(parts[key]).padStart(2, "0")}
          </div>
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/70">{label}</div>
        </div>
      ))}
    </div>
  );
}
