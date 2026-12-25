"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Info,
  Lock,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  Waves,
} from "lucide-react";
import {
  formatDisplayDate,
  formatMovement,
  formatNumber,
  formatPercent,
  formatUsd,
  getChainById,
  shortenAddress,
} from "@/lib/chains";
import { encodeEnvelopeToFragment } from "@/lib/client-storage";
import type { SafetyGrade, SignedAuditEnvelope } from "@/lib/types";
import RadarChart from "./RadarChart";

interface AuditDashboardProps {
  envelope: SignedAuditEnvelope;
  isCertificatePage?: boolean;
}

function gradeBadgeStyles(grade: SafetyGrade): string {
  switch (grade) {
    case "Strong":
      return "border-emerald-600/25 bg-emerald-50 text-emerald-800";
    case "Cautious":
      return "border-amber-600/25 bg-amber-50 text-amber-800";
    case "Elevated Risk":
      return "border-[#F35613]/30 bg-[#F35613]/10 text-[#C93F08]";
    case "Critical":
      return "border-red-600/25 bg-red-50 text-red-800";
  }
}

function scoreRingColor(score: number): string {
  if (score >= 82) return "#0F8A5F";
  if (score >= 65) return "#D97706";
  if (score >= 40) return "#F35613";
  return "#DC2626";
}

export default function AuditDashboard({
  envelope,
  isCertificatePage = false,
}: AuditDashboardProps) {
  const { payload } = envelope;
  const chain = getChainById(payload.chainId);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [tradeUsd, setTradeUsd] = useState<number>(5000);

  const encodedFragment = useMemo(
    () => encodeEnvelopeToFragment(envelope),
    [envelope],
  );
  const receiptPath = "/r/" + payload.id + "#p=" + encodedFragment;

  function copyText(key: string, text: string) {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    });
  }

  function handleCopyShareLink() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    copyText("share", origin + receiptPath);
  }

  function handleDownloadJson() {
    const blob = new Blob([JSON.stringify(envelope, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      "mintward" + payload.tokenSymbol.toLowerCase() + payload.id + ".json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const buyTax = payload.security?.buyTaxPct ?? 0;
  const sellTax = payload.security?.sellTaxPct ?? 0;
  const poolDepth = payload.liquidity?.primaryLiquidityUsd ?? 0;

  const singleSideImpactPct =
    poolDepth > 0
      ? Math.min(95, (tradeUsd / (poolDepth / 2 + tradeUsd)) * 100)
      : 0;
  const buyTaxCost = (tradeUsd * buyTax) / 100;
  const afterBuy =
    Math.max(0, tradeUsd - buyTaxCost) * (1 - singleSideImpactPct / 100);
  const sellTaxCost = (afterBuy * sellTax) / 100;
  const netRoundTripUsd = Math.max(
    0,
    (afterBuy - sellTaxCost) * (1 - singleSideImpactPct / 100),
  );
  const totalFrictionUsd = Math.max(0, tradeUsd - netRoundTripUsd);

  const movement = formatMovement(payload.liquidity?.priceChange24hPct ?? 0);
  const ringCircumference = 2 * Math.PI * 44;
  const ringOffset =
    ringCircumference - (payload.safetyScore / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Verdict Header Card */}
      <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-900/15 bg-[#EFEFEF] px-3 py-1 text-xs font-bold text-neutral-800">
                {payload.chainName}
              </span>
              <span
                className={[
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                  gradeBadgeStyles(payload.grade),
                ].join(" ")}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {payload.grade}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-900/15 bg-[#F8F8F6] px-3 py-1 text-xs font-semibold text-neutral-700">
                {payload.mode === "live"
                  ? "Primus zkTLS Attested"
                  : "Preview Mode Signed"}
              </span>
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
                {payload.tokenName}{" "}
                <span className="text-[#0F8A5F]">({payload.tokenSymbol})</span>
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                <span className="rounded-lg border border-neutral-900/15 bg-white px-2.5 py-1 font-mono text-neutral-800">
                  {payload.address}
                </span>
                <button
                  type="button"
                  onClick={() => copyText("addr", payload.address)}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-900/15 bg-[#F6F6F4] px-2.5 py-1 font-semibold text-neutral-800 transition-colors hover:border-[#F35613]/50 hover:bg-[#F2F2F0]"
                >
                  {copiedKey === "addr" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#0F8A5F]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>
                {chain && (
                  <a
                    href={chain.explorerBase + payload.address}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/25 bg-emerald-50/80 px-2.5 py-1 font-semibold text-emerald-800 transition-colors hover:bg-[#F35613]/12"
                  >
                    <span>Explorer</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600">
              <span>
                Receipt ID:{" "}
                <strong className="font-mono text-neutral-800">{payload.id}</strong>
              </span>
              <span>
                Audited:{" "}
                <strong className="text-neutral-800">
                  {formatDisplayDate(payload.createdAt)}
                </strong>
              </span>
            </div>
          </div>

          {/* Score Ring */}
          <div className="flex items-center gap-5 rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] px-6 py-4">
            <div className="relative flex h-28 w-28 items-center justify-center">
              <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="#E4E4E7"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke={scoreRingColor(payload.safetyScore)}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-extrabold text-neutral-950">
                  {payload.safetyScore}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
                  of 100
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Safety Score
              </div>
              <div className="font-display text-xl font-bold text-neutral-950">
                {payload.grade}
              </div>
              <p className="max-w-[180px] text-xs leading-relaxed text-neutral-700">
                Weighted across contract safety, tax fairness, ownership,
                holders, and pool depth.
              </p>
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-neutral-900/12 pt-5">
          {!isCertificatePage && (
            <Link
              href={receiptPath}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-[#F35613] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#D9460A]"
            >
              <FileCheck2 className="h-4 w-4" />
              <span>Open Shareable Certificate</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-[#F6F6F4] px-4 py-2.5 text-sm font-semibold text-neutral-800 transition-colors hover:border-[#F35613]/50 hover:bg-[#F2F2F0]"
          >
            {copiedKey === "share" ? (
              <>
                <Check className="h-4 w-4 text-[#0F8A5F]" />
                <span>Certificate Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy Receipt Link</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-[#F6F6F4] px-4 py-2.5 text-sm font-semibold text-neutral-800 transition-colors hover:border-[#F35613]/50 hover:bg-[#F2F2F0]"
          >
            <Download className="h-4 w-4" />
            <span>Download Proof JSON</span>
          </button>
          <Link
            href={"/verify#p=" + encodedFragment}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-[#F35613]/15"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Verify or Test Tamper</span>
          </Link>
        </div>
      </section>

      {/* Radar + Key Metrics Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-neutral-950">
                5 Axis Risk Radar
              </h3>
              <p className="text-xs text-neutral-600">
                Balanced security and liquidity telemetry
              </p>
            </div>
            <span className="rounded-full border border-emerald-600/25 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
              0 to 100 Scale
            </span>
          </div>
          <RadarChart radar={payload.radar} />
        </section>

        {/* Liquidity Overview & Order Flow */}
        <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Waves className="h-5 w-5 text-[#0F8A5F]" />
              <div>
                <h3 className="font-display text-lg font-bold text-neutral-950">
                  Live DEX Liquidity Proof
                </h3>
                <p className="text-xs text-neutral-600">
                  {payload.liquidity
                    ? "Primary venue: " +
                      payload.liquidity.topVenue +
                      " (" +
                      payload.liquidity.primaryPairLabel +
                      ")"
                    : "Run Full Audit or Liquidity Proof to load live DEX pools"}
                </p>
              </div>
            </div>
            {payload.liquidity && (
              <span
                className={[
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold",
                  movement.direction === "up"
                    ? "border border-emerald-600/25 bg-emerald-50 text-emerald-800"
                    : movement.direction === "down"
                      ? "border border-red-600/25 bg-red-50 text-red-800"
                      : "border border-neutral-900/15 bg-[#F2F2F0] text-neutral-700",
                ].join(" ")}
              >
                {movement.direction === "up" && (
                  <TrendingUp className="h-3.5 w-3.5" />
                )}
                {movement.direction === "down" && (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                <span>24h {movement.text}</span>
              </span>
            )}
          </div>

          {payload.liquidity ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
                  <div className="text-xs font-medium text-neutral-600">
                    Live Price
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                    {formatUsd(payload.liquidity.priceUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
                  <div className="text-xs font-medium text-neutral-600">
                    Primary Pool Depth
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#0F8A5F]">
                    {formatUsd(payload.liquidity.primaryLiquidityUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
                  <div className="text-xs font-medium text-neutral-600">
                    Cross Pool Liquidity
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                    {formatUsd(payload.liquidity.totalLiquidityUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
                  <div className="text-xs font-medium text-neutral-600">
                    24h Volume
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                    {formatUsd(payload.liquidity.volume24hUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
                  <div className="text-xs font-medium text-neutral-600">
                    Market Cap
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                    {formatUsd(payload.liquidity.marketCapUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
                  <div className="text-xs font-medium text-neutral-600">
                    Active DEX Pools
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                    {payload.liquidity.poolCount}
                  </div>
                </div>
              </div>

              {/* Buy vs Sell Order Flow Bar */}
              <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#0F8A5F]">
                    24h Buys: {formatNumber(payload.liquidity.buys24h)} (
                    {payload.liquidity.buySharePct}%)
                  </span>
                  <span className="text-[#DC2626]">
                    24h Sells: {formatNumber(payload.liquidity.sells24h)} (
                    {(100 - payload.liquidity.buySharePct).toFixed(1)}%)
                  </span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-red-500/25">
                  <div
                    className="h-full bg-[#0F8A5F] transition-all duration-500"
                    style={{
                      width:
                        Math.max(
                          4,
                          Math.min(96, payload.liquidity.buySharePct),
                        ) + "%",
                    }}
                  />
                </div>
              </div>

              {/* Top Pools Table */}
              {payload.liquidity.pairs.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-900/12 text-neutral-600">
                        <th className="py-2 pr-3 font-semibold">Venue</th>
                        <th className="py-2 pr-3 font-semibold">Pair</th>
                        <th className="py-2 pr-3 font-semibold">Liquidity</th>
                        <th className="py-2 pr-3 font-semibold">24h Volume</th>
                        <th className="py-2 font-semibold">24h Move</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-900/10">
                      {payload.liquidity.pairs.slice(0, 5).map((pair, idx) => {
                        const mv = formatMovement(pair.priceChange24hPct);
                        return (
                          <tr
                            key={pair.pairAddress + idx}
                            className="text-neutral-700"
                          >
                            <td className="py-2.5 pr-3 font-semibold text-neutral-950">
                              {pair.dexName}
                            </td>
                            <td className="py-2.5 pr-3 font-mono">
                              {pair.baseSymbol} / {pair.quoteSymbol}
                            </td>
                            <td className="py-2.5 pr-3 font-mono font-semibold text-[#0F8A5F]">
                              {formatUsd(pair.liquidityUsd)}
                            </td>
                            <td className="py-2.5 pr-3 font-mono">
                              {formatUsd(pair.volume24hUsd)}
                            </td>
                            <td
                              className={[
                                "py-2.5 font-semibold",
                                mv.direction === "up"
                                  ? "text-[#0F8A5F]"
                                  : mv.direction === "down"
                                    ? "text-[#DC2626]"
                                    : "text-neutral-600",
                              ].join(" ")}
                            >
                              {mv.text}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-neutral-900/15 bg-[#F8F8F6] text-sm text-neutral-600">
              Liquidity telemetry was not requested in this single source mode.
            </div>
          )}
        </section>
      </div>

      {/* Trade Tax & Slippage Impact Simulator */}
      {(payload.liquidity || payload.security) && (
        <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-lg font-bold text-neutral-950">
                Trade Tax and Slippage Impact Simulator
              </h3>
              <p className="text-sm text-neutral-700">
                Estimate round trip swap friction using the audited contract tax
                rates and live primary pool depth.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[500, 5000, 25000, 100000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTradeUsd(amt)}
                  className={[
                    "rounded-xl px-3 py-1.5 font-mono text-xs font-bold transition-colors",
                    tradeUsd === amt
                      ? "bg-[#F35613] text-white border border-neutral-900/15"
                      : "border border-neutral-900/15 bg-[#F6F6F4] text-neutral-800 hover:border-[#F35613]/50 hover:bg-[#F2F2F0]",
                  ].join(" ")}
                >
                  {formatUsd(amt)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-5">
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <label
                htmlFor="tradeUsdInput"
                className="block text-xs font-semibold text-neutral-700"
              >
                Order Size (USD)
              </label>
              <input
                id="tradeUsdInput"
                type="number"
                min={10}
                max={10000000}
                value={tradeUsd}
                onChange={(e) =>
                  setTradeUsd(Math.max(10, Number(e.target.value) || 0))
                }
                className="mt-2 w-full rounded-xl border border-neutral-900/15 bg-[#F6F6F4] px-3 py-2 font-mono text-base font-bold text-neutral-950 focus:border-[#F35613] focus:outline-none"
              />
            </div>

            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <div className="text-xs font-medium text-neutral-600">
                Buy Tax ({buyTax.toFixed(1)}%)
              </div>
              <div className="mt-2 font-mono text-xl font-bold text-neutral-950">
                {formatUsd(buyTaxCost)}
              </div>
              <div className="mt-1 text-xs text-neutral-600">
                Contract entry fee
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <div className="text-xs font-medium text-neutral-600">
                Sell Tax ({sellTax.toFixed(1)}%)
              </div>
              <div className="mt-2 font-mono text-xl font-bold text-neutral-950">
                {formatUsd(sellTaxCost)}
              </div>
              <div className="mt-1 text-xs text-neutral-600">
                Contract exit fee
              </div>
            </div>

            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4">
              <div className="text-xs font-medium text-neutral-600">
                Pool Depth Impact
              </div>
              <div className="mt-2 font-mono text-xl font-bold text-amber-800">
                {poolDepth > 0
                  ? formatPercent(singleSideImpactPct)
                  : "Not Listed"}
              </div>
              <div className="mt-1 text-xs text-neutral-600">
                Estimated per swap leg
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-600/25 bg-emerald-50 p-4">
              <div className="text-xs font-semibold text-emerald-800">
                Net Round Trip Return
              </div>
              <div className="mt-2 font-mono text-xl font-bold text-neutral-950">
                {formatUsd(netRoundTripUsd)}
              </div>
              <div className="mt-1 text-xs text-emerald-900">
                Total friction: {formatUsd(totalFrictionUsd)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Contract Security Checklist */}
      {payload.security && (
        <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-neutral-950">
                Contract Security Matrix
              </h3>
              <p className="text-sm text-neutral-700">
                12 live on chain bytecode and privilege checks from GoPlus
                Security
              </p>
            </div>
            <span className="rounded-full border border-neutral-900/15 bg-[#EFEFEF] px-3 py-1 text-xs font-semibold text-neutral-800">
              {payload.security.flags.filter((f) => f.status === "pass").length}{" "}
              of {payload.security.flags.length} Clear
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {payload.security.flags.map((flag) => (
              <div
                key={flag.id}
                className="flex flex-col justify-between rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4 transition-colors hover:border-[#F35613]/45 hover:bg-[#EFEFEF]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-bold text-neutral-950">
                    {flag.label}
                  </span>
                  <span
                    className={[
                      "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
                      flag.status === "pass"
                        ? "bg-emerald-50 text-emerald-800"
                        : flag.status === "warn"
                          ? "bg-amber-50 text-amber-800"
                          : flag.status === "risk"
                            ? "bg-red-50 text-red-800"
                            : "bg-[#F35613]/10 text-[#C93F08]",
                    ].join(" ")}
                  >
                    {flag.status === "pass" && (
                      <CheckCircle2 className="h-3 w-3" />
                    )}
                    {flag.status === "warn" && (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                    {flag.status === "risk" && (
                      <ShieldAlert className="h-3 w-3" />
                    )}
                    {flag.status === "info" && <Info className="h-3 w-3" />}
                    <span>{flag.valueText}</span>
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-neutral-700">
                  {flag.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Holder Concentration */}
      {payload.holders && (
        <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8">
          <div className="mb-5 flex items-center gap-2">
            <Users className="h-5 w-5 text-[#0F8A5F]" />
            <div>
              <h3 className="font-display text-lg font-bold text-neutral-950">
                Holder Concentration and LP Lock Audit
              </h3>
              <p className="text-sm text-neutral-700">
                Wallet distribution, creator share, and locked liquidity ratios
              </p>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
              <div className="text-xs text-neutral-600">Total Holders</div>
              <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                {formatNumber(payload.holders.holderCount)}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
              <div className="text-xs text-neutral-600">Top 10 Share</div>
              <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                {formatPercent(payload.holders.top10Percent)}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
              <div className="text-xs text-neutral-600">Creator Holding</div>
              <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                {formatPercent(payload.holders.creatorPercent)}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
              <div className="text-xs text-neutral-600">Owner Holding</div>
              <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                {formatPercent(payload.holders.ownerPercent)}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
              <div className="text-xs text-neutral-600">LP Holders</div>
              <div className="mt-1 font-mono text-lg font-bold text-neutral-950">
                {formatNumber(payload.holders.lpHolderCount)}
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5">
              <div className="text-xs text-neutral-600">Locked LP</div>
              <div className="mt-1 font-mono text-lg font-bold text-[#0F8A5F]">
                {formatPercent(payload.holders.lockedLpPercent)}
              </div>
            </div>
          </div>

          {payload.holders.topHolders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-900/12 text-neutral-600">
                    <th className="py-2 pr-3 font-semibold">Rank</th>
                    <th className="py-2 pr-3 font-semibold">Holder Address</th>
                    <th className="py-2 pr-3 font-semibold">Label</th>
                    <th className="py-2 pr-3 font-semibold">Type</th>
                    <th className="py-2 font-semibold">Supply Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900/10">
                  {payload.holders.topHolders.map((h, i) => (
                    <tr key={h.address + i} className="text-neutral-700">
                      <td className="py-2.5 pr-3 font-mono font-bold text-neutral-600">
                        #{i + 1}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-neutral-900">
                        {shortenAddress(h.address)}
                      </td>
                      <td className="py-2.5 pr-3 font-medium">{h.tag}</td>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex items-center gap-1 rounded-full border border-neutral-900/15 bg-[#EFEFEF] px-2 py-0.5 text-[11px] font-semibold text-neutral-800">
                          {h.isLocked && (
                            <Lock className="h-3 w-3 text-[#0F8A5F]" />
                          )}
                          {h.isContract ? "Contract" : "EOA Wallet"}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#F2F2F0]">
                            <div
                              className="h-full rounded-full bg-[#0F8A5F]"
                              style={{
                                width: Math.min(100, h.percent * 2) + "%",
                              }}
                            />
                          </div>
                          <span className="font-mono font-semibold text-neutral-900">
                            {formatPercent(h.percent)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Cryptographic Proof Sources */}
      <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-neutral-950">
              Cryptographic Proof Envelope
            </h3>
            <p className="text-sm text-neutral-700">
              Tamper evident source digests and signature metadata
            </p>
          </div>
          <span className="rounded-full border border-emerald-600/25 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            {envelope.signatureScheme === "primus_zktls_and_hmac"
              ? "Primus zkTLS and HMAC"
              : "Preview HMAC SHA256"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {payload.sources.map((src) => (
            <div
              key={src.source}
              className="rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-neutral-950">
                  {src.sourceLabel}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  HTTP {src.httpStatus}
                </span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-neutral-700">
                <div>
                  Captured:{" "}
                  <strong className="text-neutral-900">
                    {formatDisplayDate(src.fetchedAt)}
                  </strong>
                </div>
                <div className="truncate font-mono text-[11px] text-neutral-600">
                  SHA256: {src.responseSha256}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-neutral-900/12 bg-[#F6F6F4] p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
              Envelope Payload Hash
            </div>
            <div className="mt-1 truncate font-mono text-xs text-neutral-800">
              {envelope.payloadHash}
            </div>
          </div>
          <div className="rounded-xl border border-neutral-900/12 bg-[#F6F6F4] p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600">
              Integrity Signature
            </div>
            <div className="mt-1 truncate font-mono text-xs text-neutral-800">
              {envelope.signature}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
