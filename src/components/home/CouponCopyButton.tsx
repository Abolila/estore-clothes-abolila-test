"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export default function CouponCopyButton({ code }: { code: string }) {
  const t = useTranslations("home");
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="mt-[13px] w-full rounded-md border border-black px-3 py-2 text-sm font-semibold hover:bg-black hover:text-white"
    >
      {copied ? t("copiedCode") : t("copyCode")}
    </button>
  );
}
