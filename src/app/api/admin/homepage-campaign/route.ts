import { NextRequest, NextResponse } from "next/server";
import { requirePermission } from "@/lib/api-auth";
import {
  loadHomepageCampaignRecord,
  parseHomepageCampaign,
  saveHomepageCampaignRecord,
} from "@/lib/homepage-campaign";

export async function GET() {
  const auth = await requirePermission("marketing.view");
  if (auth instanceof NextResponse) return auth;
  const campaign = await loadHomepageCampaignRecord();
  return NextResponse.json({ campaign });
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission("marketing.edit");
  if (auth instanceof NextResponse) return auth;
  const body = await request.json();
  const campaign = parseHomepageCampaign(body);
  if (!campaign.title.en || !campaign.heroImages.length) {
    return NextResponse.json({ error: "Title and hero photos are required" }, { status: 400 });
  }
  const saved = await saveHomepageCampaignRecord(campaign);
  return NextResponse.json({ campaign: saved });
}
