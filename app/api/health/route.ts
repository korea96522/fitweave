import { NextResponse } from "next/server";
import { CLOTHSY_BASE, hasApiKey } from "@/lib/clothsy";
import { getStats } from "@/lib/serverState";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = getStats();
  return NextResponse.json(
    {
      ok: true,
      mode: hasApiKey() ? "live" : "demo",
      keyConfigured: hasApiKey(),
      baseUrl: CLOTHSY_BASE,
      stats,
      serverTime: new Date().toISOString(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
