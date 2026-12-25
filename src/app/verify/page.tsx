"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { decodeEnvelopeFromFragment } from "@/lib/client-storage";
import type { SignedAuditEnvelope, VerifyEnvelopeResult } from "@/lib/types";

export default function VerifyPage() {
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyEnvelopeResult | null>(null);
  const [tamperNotice, setTamperNotice] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash || "";
    const match = hash.match(/p=([^&]+)/);
    if (match && match[1]) {
      const decoded = decodeEnvelopeFromFragment(decodeURIComponent(match[1]));
      if (decoded) {
        const pretty = JSON.stringify(decoded, null, 2);
        setInputText(pretty);
        void runVerify(decoded);
      }
    }
  }, []);

  function parseInputToEnvelope(raw: string): SignedAuditEnvelope | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;

    if (trimmed.includes("#p=") || trimmed.includes("?p=")) {
      const m = trimmed.match(/[?#&]p=([^&\s]+)/);
      if (m && m[1]) {
        return decodeEnvelopeFromFragment(decodeURIComponent(m[1]));
      }
    }

    try {
      const parsed = JSON.parse(trimmed) as SignedAuditEnvelope;
      if (parsed && parsed.payload && parsed.payloadHash && parsed.signature) {
        return parsed;
      }
    } catch {
      return null;
    }
    return null;
  }

  async function runVerify(envelope: SignedAuditEnvelope) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ envelope }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Verification request failed.");
      }
      setResult(data as VerifyEnvelopeResult);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to verify proof envelope.",
      );
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function handleVerifySubmit(e: React.FormEvent) {
    e.preventDefault();
    setTamperNotice(null);
    const env = parseInputToEnvelope(inputText);
    if (!env) {
      setError(
        "Paste a valid Mintward receipt URL or full proof JSON envelope.",
      );
      setResult(null);
      return;
    }
    void runVerify(env);
  }

  function handleSimulateTamper() {
    const env = parseInputToEnvelope(inputText);
    if (!env) {
      setError(
        "Load a proof JSON or receipt URL first before simulating a tamper edit.",
      );
      return;
    }
    const mutated: SignedAuditEnvelope = JSON.parse(JSON.stringify(env));
    mutated.payload.safetyScore = mutated.payload.safetyScore === 99 ? 12 : 99;
    if (mutated.payload.security) {
      mutated.payload.security.sellTaxPct = 45;
    }
    setInputText(JSON.stringify(mutated, null, 2));
    setTamperNotice(
      "Simulated Tamper Applied: Altered safetyScore and sellTaxPct without re signing. Watch verification reject it below.",
    );
    void runVerify(mutated);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl space-y-3 rounded-3xl border border-neutral-900/15 bg-white/90 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F35613]/30 bg-[#F35613]/10 px-3.5 py-1 text-xs font-bold text-[#C93F08]">
          <FileSearch className="h-3.5 w-3.5 text-[#F35613]" />
          <span>Independent Proof Verification</span>
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">
          Verify Any Mintward Token Audit Receipt
        </h1>
        <p className="text-base leading-relaxed text-neutral-700">
          Paste any Mintward certificate link or downloaded proof JSON below.
          Mintward recomputes the canonical SHA256 digest, verifies the server
          signature, and checks Primus zkTLS attestations when live keys are
          active.
        </p>
      </div>

      <form
        onSubmit={handleVerifySubmit}
        className="space-y-4 rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8"
      >
        <label
          htmlFor="proofInput"
          className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
        >
          Mintward Receipt Link or Proof JSON
        </label>
        <textarea
          id="proofInput"
          rows={10}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Paste a Mintward certificate link or complete JSON proof envelope here"
          className="w-full rounded-2xl border border-neutral-900/20 bg-[#FAFAFA] p-4 font-mono text-xs text-neutral-900 placeholder:font-sans placeholder:text-neutral-500 focus:border-[#F35613] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F35613]/20"
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-[#F35613] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#D9460A] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            <span>Verify Proof Integrity</span>
          </button>

          <button
            type="button"
            disabled={loading || !inputText.trim()}
            onClick={handleSimulateTamper}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-600/35 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
          >
            <FlaskConical className="h-4 w-4 text-[#D97706]" />
            <span>Simulate Tamper</span>
          </button>
        </div>

        {tamperNotice && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-600/30 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
            <span>{tamperNotice}</span>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-red-600/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">
            {error}
          </div>
        )}
      </form>

      {result && (
        <section
          className={[
            "rounded-3xl border bg-white/94 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8",
            result.valid ? "border-emerald-600/35" : "border-red-600/40",
          ].join(" ")}
        >
          <div className="flex items-start gap-4">
            <div
              className={[
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
                result.valid
                  ? "bg-emerald-50 text-[#0F8A5F]"
                  : "bg-red-50 text-[#DC2626]",
              ].join(" ")}
            >
              {result.valid ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <ShieldAlert className="h-7 w-7" />
              )}
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-neutral-950">
                {result.valid ? "Proof Verified Authentic" : "Verification Failed"}
              </h2>
              <p className="text-sm text-neutral-700">{result.summary}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <div className="text-xs font-medium text-neutral-600">Token</div>
              <div className="mt-1 font-display text-sm font-bold text-neutral-950">
                {result.tokenLabel}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <div className="text-xs font-medium text-neutral-600">Network</div>
              <div className="mt-1 font-display text-sm font-bold text-neutral-950">
                {result.chainName}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <div className="text-xs font-medium text-neutral-600">Canonical Digest</div>
              <div
                className={[
                  "mt-1 text-sm font-bold",
                  result.hashMatches ? "text-[#0F8A5F]" : "text-[#DC2626]",
                ].join(" ")}
              >
                {result.hashMatches ? "Digest Matches" : "Digest Mismatch"}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <div className="text-xs font-medium text-neutral-600">Signature Status</div>
              <div
                className={[
                  "mt-1 text-sm font-bold",
                  result.hmacValid ? "text-[#0F8A5F]" : "text-[#DC2626]",
                ].join(" ")}
              >
                {result.hmacValid ? "Valid Signature" : "Invalid Signature"}
              </div>
            </div>
          </div>

          {result.primusChecks.length > 0 && (
            <div className="mt-5 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Source Attestation Checks
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {result.primusChecks.map((chk) => (
                  <div
                    key={chk.source}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4"
                  >
                    <div>
                      <div className="text-sm font-bold text-neutral-950">
                        {chk.sourceLabel}
                      </div>
                      <div className="mt-1 text-xs text-neutral-700">
                        {chk.reason}
                      </div>
                    </div>
                    <span
                      className={[
                        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold",
                        chk.verified
                          ? "bg-emerald-50 text-[#0F8A5F]"
                          : "bg-red-50 text-[#DC2626]",
                      ].join(" ")}
                    >
                      {chk.verified ? "Verified" : "Rejected"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
