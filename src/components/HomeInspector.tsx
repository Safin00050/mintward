"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  Clock,
  Layers,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Waves,
} from "lucide-react";
import {
  AUDIT_MODES,
  SUPPORTED_CHAINS,
  TOKEN_PRESETS,
  formatDisplayDate,
  isValidEvmAddress,
} from "@/lib/chains";
import {
  loadRecentAudits,
  saveRecentAudit,
  type RecentAuditItem,
} from "@/lib/client-storage";
import type {
  AuditMode,
  ChainId,
  SignedAuditEnvelope,
  TokenPreset,
} from "@/lib/types";
import AuditDashboard from "./AuditDashboard";

const ROTATING_PHRASES = [
  "Honeypot Traps",
  "Hidden Owner Keys",
  "Thin DEX Pools",
  "Swap Tax Surprises",
];

export default function HomeInspector() {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [chainId, setChainId] = useState<ChainId>("1");
  const [address, setAddress] = useState<string>("");
  const [auditMode, setAuditMode] = useState<AuditMode>("full");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<SignedAuditEnvelope | null>(null);
  const [recentAudits, setRecentAudits] = useState<RecentAuditItem[]>([]);

  useEffect(() => {
    setRecentAudits(loadRecentAudits());
    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % ROTATING_PHRASES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  async function executeAudit(
    targetChain: ChainId,
    targetAddr: string,
    targetMode: AuditMode,
  ) {
    const cleanAddr = targetAddr.trim();
    if (!cleanAddr) {
      setError(
        "Please paste a 42 character EVM token contract address starting with 0x, or pick a One Click Preset below.",
      );
      return;
    }
    if (!isValidEvmAddress(cleanAddr)) {
      setError(
        "Please enter a valid 42 character EVM contract address starting with 0x.",
      );
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chainId: targetChain,
          address: cleanAddr,
          auditMode: targetMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Token audit could not be completed.");
      }
      const signed = data as SignedAuditEnvelope;
      setEnvelope(signed);
      setRecentAudits(saveRecentAudit(signed));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete live token audit right now.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handlePresetClick(preset: TokenPreset) {
    setChainId(preset.chainId);
    setAddress(preset.address);
    setAuditMode("full");
    void executeAudit(preset.chainId, preset.address, "full");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void executeAudit(chainId, address, auditMode);
  }

  return (
    <div>
      {/* Hero & Inspector Shell */}
      <section className="pb-14 pt-10 sm:pb-16 sm:pt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl rounded-3xl border border-neutral-900/15 bg-white/88 px-6 py-8 text-center shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:px-10 sm:py-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#F35613]/30 bg-[#F35613]/10 px-4 py-1.5 text-xs font-bold text-[#C93F08]">
              <Sparkles className="h-3.5 w-3.5 text-[#F35613]" />
              <span>Dual Source Token Audit Engine for Primus zkTLS</span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-neutral-950 sm:text-5xl lg:text-6xl">
              Prove Token Safety Before{" "}
              <span
                key={phraseIndex}
                className="animate-word-swap inline-block text-[#F35613] no-underline"
              >
                {ROTATING_PHRASES[phraseIndex]}
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-neutral-700 sm:text-lg">
              Mintward cross checks any EVM token contract across GoPlus Security
              and DexScreener in real time. Verify honeypot status, buy and sell
              taxes, owner privileges, top holder concentration, and live DEX
              pool liquidity inside one portable, tamper evident proof receipt
              built for Primus Labs zkTLS.
            </p>
          </div>

          {/* Main Interactive Inspector Card */}
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-8 max-w-5xl rounded-3xl border border-neutral-900/15 bg-white/92 p-5 shadow-[0_8px_30px_rgba(17,17,17,0.07)] backdrop-blur-md sm:p-8"
          >
            {/* Step 1: Chain Selection */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                  1. Select Blockchain Network
                </label>
                <span className="text-xs font-semibold text-neutral-600">
                  6 Major EVM Networks
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SUPPORTED_CHAINS.map((chain) => {
                  const selected = chainId === chain.id;
                  return (
                    <button
                      key={chain.id}
                      type="button"
                      onClick={() => setChainId(chain.id)}
                      className={[
                        "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all sm:text-sm",
                        selected
                          ? "border-[#F35613] bg-[#F35613] text-white shadow-xs"
                          : "border-neutral-900/15 bg-[#F6F6F4] text-neutral-800 hover:border-[#F35613]/50 hover:bg-white",
                      ].join(" ")}
                    >
                      <span>{chain.name}</span>
                      <span
                        className={[
                          "rounded-md px-1.5 py-0.5 font-mono text-[10px]",
                          selected
                            ? "bg-white/20 text-white"
                            : "bg-neutral-900/8 text-neutral-700",
                        ].join(" ")}
                      >
                        {chain.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Contract Address & Submit */}
            <div className="mt-6 space-y-2.5">
              <label
                htmlFor="contractAddress"
                className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
              >
                2. Token Contract Address
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                  <input
                    id="contractAddress"
                    type="text"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Paste any EVM token contract address starting with 0x"
                    className="w-full rounded-2xl border border-neutral-900/20 bg-white py-3.5 pl-11 pr-4 font-mono text-sm text-neutral-950 placeholder:font-sans placeholder:text-neutral-500 focus:border-[#F35613] focus:outline-none focus:ring-2 focus:ring-[#F35613]/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-neutral-900/15 bg-[#F35613] px-6 py-3.5 font-display text-sm font-bold text-white shadow-sm transition-all hover:bg-[#D9460A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Auditing Token</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      <span>Run Live Audit</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* One Click Presets */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-neutral-700">
                One Click Presets:
              </span>
              {TOKEN_PRESETS.map((preset) => (
                <button
                  key={preset.chainId + preset.symbol}
                  type="button"
                  disabled={loading}
                  onClick={() => handlePresetClick(preset)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-900/15 bg-[#F6F6F4] px-3 py-1 text-xs font-semibold text-neutral-800 transition-colors hover:border-[#F35613]/60 hover:bg-[#F35613]/10 hover:text-[#C93F08] disabled:opacity-50"
                >
                  <span className="font-bold text-[#F35613]">
                    {preset.symbol}
                  </span>
                  <span className="text-neutral-400">/</span>
                  <span>
                    {SUPPORTED_CHAINS.find((c) => c.id === preset.chainId)?.shortName}
                  </span>
                </button>
              ))}
            </div>

            {/* Step 3: Verification Mode */}
            <div className="mt-6 space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700">
                3. Audit Verification Mode
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {AUDIT_MODES.map((m) => {
                  const active = auditMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAuditMode(m.id)}
                      className={[
                        "flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all",
                        active
                          ? "border-[#F35613] bg-[#F35613]/8 ring-1 ring-[#F35613]/25"
                          : "border-neutral-900/12 bg-[#F8F8F6] hover:border-[#F35613]/45 hover:bg-white",
                      ].join(" ")}
                    >
                      <span className="font-display text-sm font-bold text-neutral-950">
                        {m.title}
                      </span>
                      <span className="mt-1 text-xs leading-relaxed text-neutral-600">
                        {m.subtitle}
                      </span>
                      <span
                        className={[
                          "mt-2.5 rounded-md border px-2 py-0.5 text-[10px] font-bold",
                          active
                            ? "border-[#F35613]/30 bg-white text-[#C93F08]"
                            : "border-neutral-900/12 bg-white text-neutral-700",
                        ].join(" ")}
                      >
                        {m.sourcesLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="mt-5 rounded-2xl border border-amber-600/30 bg-amber-50/95 px-4 py-3 text-sm font-medium text-amber-900">
                {error}
              </div>
            )}
          </form>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl space-y-14 px-4 pt-2 sm:px-6 lg:px-8">
        {/* Loading Skeleton */}
        {loading && (
          <div className="rounded-3xl border border-neutral-900/15 bg-white/92 p-8 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-[#F35613]" />
              <span className="font-display text-base font-bold text-neutral-950">
                Fetching live GoPlus Security and DexScreener telemetry...
              </span>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="h-24 animate-pulse rounded-2xl bg-neutral-200/80" />
              <div className="h-24 animate-pulse rounded-2xl bg-neutral-200/80" />
              <div className="h-24 animate-pulse rounded-2xl bg-neutral-200/80" />
            </div>
          </div>
        )}

        {/* Live Audit Result Dashboard */}
        {!loading && envelope && <AuditDashboard envelope={envelope} />}

        {/* Recent Audits */}
        {recentAudits.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-900/15 bg-white/88 px-5 py-3.5 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-[#F35613]" />
                <h2 className="font-display text-xl font-bold text-neutral-950">
                  Recent Local Audits
                </h2>
              </div>
              <span className="text-xs font-medium text-neutral-600">
                Saved in your browser for instant reopening
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {recentAudits.map((item) => (
                <Link
                  key={item.id}
                  href={"/r/" + item.id + "#p=" + item.encoded}
                  className="group rounded-2xl border border-neutral-900/15 bg-white/90 p-4 shadow-[0_6px_22px_rgba(17,17,17,0.05)] backdrop-blur-md transition-all hover:border-[#F35613]/60 hover:bg-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold text-neutral-950 group-hover:text-[#F35613]">
                      {item.tokenSymbol}
                    </span>
                    <span className="rounded-full border border-emerald-600/25 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-bold text-[#0F8A5F]">
                      {item.safetyScore} / 100
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-medium text-neutral-700">
                    {item.tokenName} on {item.chainName}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-neutral-600">
                    <span>{item.grade}</span>
                    <span>{formatDisplayDate(item.createdAt)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Architecture Explainer */}
        <section className="space-y-6">
          <div className="max-w-3xl rounded-3xl border border-neutral-900/15 bg-white/88 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.05)] backdrop-blur-md sm:p-7">
            <h2 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
              Why Dual Source Security and Liquidity Proof Matters
            </h2>
            <p className="mt-2 text-base leading-relaxed text-neutral-700">
              Checking only contract code misses thin or drained DEX pools, while
              checking only price charts misses honeypot traps and hidden mint
              authority. Mintward binds both live registries together inside one
              verifiable proof receipt.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-3xl border border-neutral-900/15 bg-white/90 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#F35613]/25 bg-[#F35613]/10 text-[#F35613]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-neutral-950">
                GoPlus Contract Security
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                Audits live honeypot simulation, buy and sell taxes, verified
                source status, proxy upgrades, mint authority, blacklist hooks,
                and top 10 holder concentration across major EVM chains.
              </p>
            </div>

            <div className="rounded-3xl border border-neutral-900/15 bg-white/90 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-600/25 bg-emerald-50 text-[#0F8A5F]">
                <Waves className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-neutral-950">
                DexScreener Pool Telemetry
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                Captures real time spot price, primary pool liquidity depth, 24h
                trading volume, buy and sell order flow, and price impact across
                active decentralized exchange pairs.
              </p>
            </div>

            <div className="rounded-3xl border border-neutral-900/15 bg-white/90 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-neutral-900/15 bg-neutral-950 text-white">
                <Layers className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-neutral-950">
                Primus zkTLS Proof Architecture
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-700">
                Every audit is canonicalized, hashed, and sealed into a portable
                certificate URL. When Primus App credentials are configured,
                Mintward upgrades automatically to live zkTLS proxy attestation.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md">
            <div className="flex items-start gap-3">
              <Activity className="mt-0.5 h-5 w-5 shrink-0 text-[#F35613]" />
              <div>
                <h3 className="font-display text-base font-bold text-neutral-950">
                  Independent Tamper Verification
                </h3>
                <p className="mt-1 text-sm text-neutral-700">
                  Anyone who receives a Mintward certificate link or proof JSON
                  can independently verify that no tax rate, liquidity figure, or
                  safety score was edited after capture.
                </p>
              </div>
            </div>
            <Link
              href="/verify"
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-[#F35613] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#D9460A]"
            >
              <span>Open Proof Verifier</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
