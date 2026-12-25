import { NextResponse } from "next/server";
import {
  canonicalJson,
  sha256Hex,
  verifyPayloadSignature,
} from "@/lib/hmac";
import { verifyPrimusRecord } from "@/lib/primus";
import type { SignedAuditEnvelope, VerifyEnvelopeResult } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const envelope = (body.envelope ?? body) as Partial<SignedAuditEnvelope>;

    if (
      !envelope ||
      !envelope.payload ||
      typeof envelope.payload !== "object" ||
      typeof envelope.payloadHash !== "string" ||
      typeof envelope.signature !== "string"
    ) {
      return NextResponse.json(
        { error: "Proof payload is missing required envelope fields." },
        { status: 400 },
      );
    }

    const recomputedHash = sha256Hex(canonicalJson(envelope.payload));
    const hashMatches = recomputedHash === envelope.payloadHash;
    const hmacValid =
      hashMatches &&
      verifyPayloadSignature(envelope.payloadHash, envelope.signature);

    const sources = Array.isArray(envelope.payload.sources)
      ? envelope.payload.sources
      : [];

    const primusChecks: VerifyEnvelopeResult["primusChecks"] = [];
    let allPrimusOk = true;

    for (const src of sources) {
      if (src.mode === "live" && src.attestation) {
        const ok = await verifyPrimusRecord(src.attestation);
        if (!ok) allPrimusOk = false;
        primusChecks.push({
          source: src.source,
          sourceLabel: src.sourceLabel,
          verified: ok,
          reason: ok
            ? "Primus zkTLS cryptographic signature verified."
            : "Primus zkTLS signature check failed or keys are unavailable.",
        });
      } else {
        primusChecks.push({
          source: src.source,
          sourceLabel: src.sourceLabel,
          verified: hashMatches && hmacValid,
          reason:
            hashMatches && hmacValid
              ? "Preview mode HMAC integrity verified."
              : "Payload hash mismatch detected.",
        });
      }
    }

    const isLive = envelope.payload.mode === "live";
    const valid = hashMatches && hmacValid && (!isLive || allPrimusOk);

    const result: VerifyEnvelopeResult = {
      valid,
      mode: envelope.payload.mode,
      hashMatches,
      hmacValid,
      primusChecks,
      summary: valid
        ? isLive
          ? "All Primus zkTLS signatures and envelope hashes are authentic."
          : "Preview integrity check passed. No fields were altered after signing."
        : !hashMatches
          ? "Tampering detected. One or more audit fields were altered after signing."
          : "Signature mismatch. Envelope was not signed with this server key.",
      receiptId: String(envelope.payload.id ?? "Unknown"),
      tokenLabel: `${envelope.payload.tokenName ?? "Token"} (${envelope.payload.tokenSymbol ?? "TOKEN"})`,
      chainName: String(envelope.payload.chainName ?? "Unknown"),
      safetyScore: Number(envelope.payload.safetyScore ?? 0),
      grade: envelope.payload.grade ?? "Cautious",
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not parse proof envelope.",
      },
      { status: 400 },
    );
  }
}
