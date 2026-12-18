"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

/** Customer return request: verified by order number + phone, reviewed in admin → Returns. */
export function ReturnRequestForm() {
  const t = useTranslations("returns");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    setError("");
    const res = await fetch("/api/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: f.get("orderNumber"), phone: f.get("phone"), reason: f.get("reason") }),
    });
    if (res.ok) return setState("done");
    const j = await res.json().catch(() => ({}));
    setError(j.error || t("formError"));
    setState("error");
  }

  if (state === "done") return <p role="status" className="rounded-lg bg-gray-100 p-4 text-gray-900">{t("formSuccess")}</p>;

  const input = "mt-1 w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-black";
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-phi-lg border border-gray-200 bg-white p-[21px]">
      <h2 className="text-xl font-semibold">{t("formTitle")}</h2>
      <label className="block text-sm font-medium">{t("formOrderNumber")}
        <input name="orderNumber" required minLength={3} className={input} autoComplete="off" />
      </label>
      <label className="block text-sm font-medium">{t("formPhone")}
        <input name="phone" type="tel" required className={input} autoComplete="tel" dir="ltr" />
      </label>
      <label className="block text-sm font-medium">{t("formReason")}
        <textarea name="reason" required minLength={3} rows={4} className={input} />
      </label>
      {state === "error" && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={state === "sending"} className="min-h-[44px] rounded-full bg-black px-[21px] py-[13px] font-semibold text-white disabled:opacity-60">
        {t("formSubmit")}
      </button>
    </form>
  );
}
