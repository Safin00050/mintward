"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Printer, ShieldAlert } from "lucide-react";
import {
  decodeEnvelopeFromFragment,
  loadRecentAudits,
} from "@/lib/client-storage";
import type { SignedAuditEnvelope, VerifyEnvelopeResult } from "@/lib/types";
import AuditDashboard from "./AuditDashboard";

interface ReceiptLoaderProps {
  receiptId: string;
}

export default function ReceiptLoader({ receiptId }: ReceiptLoaderProps) {
  const [envelope, setEnvelope] = useState<SignedAuditEnvelope | null>(null);
  const [verifyResult, setVerifyResult] =
    useState<VerifyEnvelopeResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let found: SignedAuditEnvelope | null = null;
    if (typeof window !== "undefined") {
      const hash = window.location.hash || "";
      const match = hash.match(/p=([^&]+)/);
      if (match && match[1]) {
        found = decodeEnvelopeFromFragment(decodeURIComponent(match[1]));
      }
      if (!found) {
        const local = loadRecentAudits().find((r) => r.id === receiptId);
        if (local) {
          found = decodeEnvelopeFromFragment(local.encoded);
        }
      }
    }

    if (!found) {
      setNotFound(true);
      return;
    }

    setEnvelope(found);

    fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ envelope: found }),
    })
      .then((r) => r.json())
      .then((data: VerifyEnvelopeResult) => setVerifyResult(data))
      .catch(() => {
        // ignore network hiccup
      });
  }, [receiptId]);

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-neutral-900/15 bg-white/92 p-10 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-600/20 bg-red-50 text-[#DC2626]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-neutral-950">
            Certificate Payload Not Found
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
            Mintward certificates are portable and self contained inside the
            shareable URL fragment. Open the original share link or run a fresh
            live token audit below.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-[#F35613] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#D9460A]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Run Fresh Audit</span>
            </Link>
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-white px-5 py-2.5 text-sm font-bold text-neutral-900 transition-colors hover:bg-neutral-100"
            >
              <span>Open Verifier</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!envelope) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-52 animate-pulse rounded-3xl border border-neutral-900/15 bg-white/85 backdrop-blur-md" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-white/90 px-3.5 py-2 text-sm font-semibold text-neutral-800 shadow-xs backdrop-blur-md transition-colors hover:border-[#F35613]/45 hover:text-[#C93F08]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Run Another Token Audit</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-white/90 px-4 py-2 text-sm font-semibold text-neutral-900 shadow-xs backdrop-blur-md transition-colors hover:border-[#F35613]/45 hover:bg-white"
        >
          <Printer className="h-4 w-4" />
          <span>Print Certificate</span>
        </button>
      </div>

      {verifyResult && (
        <div
          className={[
            "flex items-center gap-3 rounded-2xl border px-5 py-3.5 text-sm font-semibold shadow-xs backdrop-blur-md",
            verifyResult.valid
              ? "border-emerald-600/25 bg-emerald-50/95 text-emerald-900"
              : "border-red-600/25 bg-red-50/95 text-red-900",
          ].join(" ")}
        >
          {verifyResult.valid ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0F8A5F]" />
          ) : (
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#DC2626]" />
          )}
          <span>{verifyResult.summary}</span>
        </div>
      )}

      <AuditDashboard envelope={envelope} isCertificatePage />
    </div>
  );
}
