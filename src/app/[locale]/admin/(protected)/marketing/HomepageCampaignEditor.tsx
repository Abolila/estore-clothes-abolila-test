"use client";

import { useEffect, useState } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/admin/ui";

type L3 = { ar: string; en: string; he: string };

type Campaign = {
  title: L3;
  subtitle: L3;
  ctaLabel: L3;
  href: string;
  heroImages: string[];
  categoryImages: { women: string; men: string; kids: string; shoes: string };
};

const empty: Campaign = {
  title: { ar: "", en: "", he: "" },
  subtitle: { ar: "", en: "", he: "" },
  ctaLabel: { ar: "", en: "", he: "" },
  href: "/products",
  heroImages: [],
  categoryImages: { women: "", men: "", kids: "", shoes: "" },
};

function copy(locale: string, ar: string, he: string, en: string) {
  if (locale === "ar") return ar;
  if (locale === "he") return he;
  return en;
}

export function HomepageCampaignEditor({ locale }: { locale: string }) {
  const [form, setForm] = useState<Campaign>(empty);
  const [heroText, setHeroText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/homepage-campaign");
    const data = await res.json();
    const campaign = (data.campaign ?? empty) as Campaign;
    setForm(campaign);
    setHeroText((campaign.heroImages ?? []).join("\n"));
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function save() {
    setSaving(true);
    setMessage("");
    const heroImages = heroText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const res = await fetch("/api/admin/homepage-campaign", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, heroImages }),
    });
    if (!res.ok) {
      setMessage(copy(locale, "تعذر الحفظ.", "השמירה נכשלה.", "Could not save the homepage campaign."));
      setSaving(false);
      return;
    }
    const data = await res.json();
    setForm(data.campaign);
    setHeroText((data.campaign.heroImages ?? []).join("\n"));
    setMessage(copy(locale, "تم حفظ حملة الصفحة الرئيسية.", "קמפיין דף הבית נשמר.", "Homepage campaign saved."));
    setSaving(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {copy(locale, "حملة الصفحة الرئيسية", "קמפיין דף הבית", "Homepage campaign")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {copy(
            locale,
            "العنوان والوصف وصورة البطل الأولى وبطاقات الأقسام تظهر في الصفحة الرئيسية. شرائح الأزياء الإضافية تُعدَّل في src/config/homepage-slides.ts. الدفع عند الاستلام فقط.",
            "הכותרת, התיאור, תמונת הגיבור הראשונה וכרטיסי הקטגוריות מופיעים בדף הבית. שקופיות האופנה הנוספות נערכות ב-src/config/homepage-slides.ts. תשלום במזומן במסירה בלבד.",
            "Title, subtitle, the first hero photo, and category cards appear on the store homepage. Extra fashion slides are edited in src/config/homepage-slides.ts. Cash on delivery only.",
          )}
        </p>
        {loading ? (
          <p>…</p>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <Input label={copy(locale, "العنوان بالعربية", "כותרת בערבית", "Arabic title")} value={form.title.ar} onChange={(e) => setForm({ ...form, title: { ...form.title, ar: e.target.value } })} />
              <Input label={copy(locale, "العنوان بالإنجليزية", "כותרת באנגלית", "English title")} value={form.title.en} onChange={(e) => setForm({ ...form, title: { ...form.title, en: e.target.value } })} />
              <Input label={copy(locale, "العنوان بالعبرية", "כותרת בעברית", "Hebrew title")} value={form.title.he} onChange={(e) => setForm({ ...form, title: { ...form.title, he: e.target.value } })} />
              <Input label={copy(locale, "الوصف بالعربية", "תיאור בערבית", "Arabic subtitle")} value={form.subtitle.ar} onChange={(e) => setForm({ ...form, subtitle: { ...form.subtitle, ar: e.target.value } })} />
              <Input label={copy(locale, "الوصف بالإنجليزية", "תיאור באנגלית", "English subtitle")} value={form.subtitle.en} onChange={(e) => setForm({ ...form, subtitle: { ...form.subtitle, en: e.target.value } })} />
              <Input label={copy(locale, "الوصف بالعبرية", "תיאור בעברית", "Hebrew subtitle")} value={form.subtitle.he} onChange={(e) => setForm({ ...form, subtitle: { ...form.subtitle, he: e.target.value } })} />
              <Input label={copy(locale, "زر العربية", "כפתור בערבית", "Arabic button")} value={form.ctaLabel.ar} onChange={(e) => setForm({ ...form, ctaLabel: { ...form.ctaLabel, ar: e.target.value } })} />
              <Input label={copy(locale, "زر الإنجليزية", "כפתור באנגלית", "English button")} value={form.ctaLabel.en} onChange={(e) => setForm({ ...form, ctaLabel: { ...form.ctaLabel, en: e.target.value } })} />
              <Input label={copy(locale, "زر العبرية", "כפתור בעברית", "Hebrew button")} value={form.ctaLabel.he} onChange={(e) => setForm({ ...form, ctaLabel: { ...form.ctaLabel, he: e.target.value } })} />
            </div>
            <Input
              label={copy(locale, "رابط الزر", "קישור הכפתור", "Button link")}
              value={form.href}
              onChange={(e) => setForm({ ...form, href: e.target.value })}
            />
            <label className="block text-sm font-medium">
              {copy(locale, "صور البطل (مسار واحد في كل سطر)", "תמונות גיבור (נתיב בכל שורה)", "Hero photos (one path per line)")}
              <textarea
                className="mt-1 min-h-28 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                value={heroText}
                onChange={(e) => setHeroText(e.target.value)}
              />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              {(["women", "men", "kids", "shoes"] as const).map((key) => (
                <Input
                  key={key}
                  label={copy(
                    locale,
                    `صورة قسم ${key === "women" ? "نسائي" : key === "men" ? "رجالي" : key === "kids" ? "أطفال" : "أحذية"}`,
                    `תמונת ${key === "women" ? "נשים" : key === "men" ? "גברים" : key === "kids" ? "ילדים" : "נעליים"}`,
                    `${key[0].toUpperCase()}${key.slice(1)} card photo`,
                  )}
                  value={form.categoryImages[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      categoryImages: { ...form.categoryImages, [key]: e.target.value },
                    })
                  }
                />
              ))}
            </div>
            <Button onClick={save} disabled={saving}>
              {copy(locale, "حفظ الحملة", "שמירת הקמפיין", "Save campaign")}
            </Button>
            {message ? <p className="text-sm">{message}</p> : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
