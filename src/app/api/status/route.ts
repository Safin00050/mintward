import { NextResponse } from "next/server";
import { SUPPORTED_CHAINS } from "@/lib/chains";
import { primusCredentials } from "@/lib/secrets";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const creds = primusCredentials();
  return NextResponse.json({
    primusConfigured: creds.live,
    mode: creds.live ? "live" : "preview",
    chains: SUPPORTED_CHAINS.map((c) => ({
      id: c.id,
      name: c.name,
      shortName: c.shortName,
    })),
  });
}
