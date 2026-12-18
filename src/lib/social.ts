/**
 * Social publishing adapters (Meta Graph API). Credentials come ONLY from env:
 *   META_GRAPH_VERSION (default v21.0), FACEBOOK_PAGE_ID, FACEBOOK_PAGE_TOKEN,
 *   INSTAGRAM_USER_ID, INSTAGRAM_TOKEN, SITE_URL (absolute URL used for media links)
 * TikTok has no unaudited public-post API → returns an explicit "unsupported".
 * Only APPROVED posts are ever published (enforced in the API route).
 */
export type PublishResult = { ok: true; externalId: string } | { ok: false; error: string };

const v = () => process.env.META_GRAPH_VERSION || "v21.0";

async function graph(path: string, params: Record<string, string>): Promise<{ id?: string; error?: { message: string } }> {
  const res = await fetch(`https://graph.facebook.com/${v()}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  return res.json();
}

export function absoluteMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = process.env.SITE_URL;
  return base ? new URL(url, base).toString() : null;
}

export async function publishSocial(platform: string, caption: string, mediaUrl?: string | null): Promise<PublishResult> {
  const media = absoluteMediaUrl(mediaUrl);
  try {
    if (platform === "facebook") {
      const page = process.env.FACEBOOK_PAGE_ID, token = process.env.FACEBOOK_PAGE_TOKEN;
      if (!page || !token) return { ok: false, error: "FACEBOOK_PAGE_ID / FACEBOOK_PAGE_TOKEN not configured" };
      const r = media
        ? await graph(`${page}/photos`, { url: media, caption, access_token: token })
        : await graph(`${page}/feed`, { message: caption, access_token: token });
      return r.id ? { ok: true, externalId: r.id } : { ok: false, error: r.error?.message ?? "Facebook publish failed" };
    }
    if (platform === "instagram") {
      const user = process.env.INSTAGRAM_USER_ID, token = process.env.INSTAGRAM_TOKEN;
      if (!user || !token) return { ok: false, error: "INSTAGRAM_USER_ID / INSTAGRAM_TOKEN not configured" };
      if (!media || /\.svg$/i.test(media)) return { ok: false, error: "Instagram needs a public JPG/PNG URL (set SITE_URL, approve a raster image)" };
      const c = await graph(`${user}/media`, { image_url: media, caption, access_token: token });
      if (!c.id) return { ok: false, error: c.error?.message ?? "Instagram container failed" };
      const p = await graph(`${user}/media_publish`, { creation_id: c.id, access_token: token });
      return p.id ? { ok: true, externalId: p.id } : { ok: false, error: p.error?.message ?? "Instagram publish failed" };
    }
    return { ok: false, error: `${platform} publishing is not supported yet (needs an audited app)` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Network error" };
  }
}
