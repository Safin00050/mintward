import { NextResponse } from "next/server";
import { runTokenAudit } from "@/lib/audit";
import { isValidChainId, isValidEvmAddress } from "@/lib/chains";
import type { AuditMode } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const VALID_MODES: AuditMode[] = ["full", "security", "liquidity", "holders"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const chainId = String(body.chainId ?? "1").trim();
    const address = String(body.address ?? "").trim();
    const auditModeRaw = String(body.auditMode ?? "full").trim() as AuditMode;

    if (!isValidChainId(chainId)) {
      return NextResponse.json(
        { error: "Unsupported blockchain network selected." },
        { status: 400 },
      );
    }

    if (!isValidEvmAddress(address)) {
      return NextResponse.json(
        { error: "Enter a valid 42 character EVM contract address starting with 0x." },
        { status: 400 },
      );
    }

    const auditMode: AuditMode = VALID_MODES.includes(auditModeRaw)
      ? auditModeRaw
      : "full";

    const envelope = await runTokenAudit({
      chainId,
      address,
      auditMode,
    });

    return NextResponse.json(envelope);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Audit request failed. Please verify the contract address and network.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
