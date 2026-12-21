import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { getSeoMessages, storefrontMetadata } from "@/lib/seo";

interface Props {
  params: Promise<{ locale: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const messages = await getSeoMessages(locale);
  return storefrontMetadata({
    locale,
    path: "/lookbook",
    title: messages.seo.lookbookTitle,
    description: messages.seo.lookbookDescription,
  });
}

/** Public Lookbook: only admin-APPROVED media assets (images + videos) are shown. */
export default async function LookbookPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("lookbook");

  let assets: { id: string; kind: string; style: string; url: string | null }[] = [];
  try {
    assets = await prisma.mediaAsset.findMany({
      where: { status: "APPROVED", url: { not: null } },
      orderBy: { createdAt: "desc" },
      select: { id: true, kind: true, style: true, url: true },
      take: 60,
    });
  } catch {
    assets = [];
  }

  return (
    <div className="container-store py-[55px]">
      <header className="mb-[34px]">
        <h1 className="text-fib-xl font-bold">{t("title")}</h1>
        <p className="mt-2 text-gray-600">{t("subtitle")}</p>
      </header>

      {assets.length === 0 ? (
        <p className="py-[89px] text-center text-gray-600">{t("empty")}</p>
      ) : (
        <div className="columns-2 gap-[13px] md:columns-3 md:gap-[21px]">
          {assets.map((a) => (
            <figure key={a.id} className="mb-[13px] break-inside-avoid overflow-hidden rounded-phi bg-gray-100 md:mb-[21px]">
              {a.kind === "VIDEO" && /\.(mp4|webm)$/i.test(a.url ?? "") ? (
                <video src={a.url ?? undefined} className="w-full" autoPlay muted loop playsInline controls={false} aria-label={a.style} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.url ?? ""} alt={a.style.replace(/-/g, " ")} className="w-full" loading="lazy" />
              )}
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
