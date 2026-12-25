import {
  formatDexName,
  getChainById,
  sanitizeDisplayText,
} from "./chains";
import {
  canonicalJson,
  generateReceiptId,
  sha256Hex,
  signPayloadHash,
} from "./hmac";
import { attestSourceUrl } from "./primus";
import { primusCredentials } from "./secrets";
import type {
  AuditMode,
  AuditReceiptPayload,
  ChainId,
  ContractSecuritySummary,
  DexPairSummary,
  HolderEntry,
  HolderSummary,
  LiquiditySummary,
  RadarScores,
  SafetyGrade,
  SecurityFlag,
  SignedAuditEnvelope,
  SourceProofRecord,
} from "./types";

interface CacheEntry {
  expiresAt: number;
  body: string;
}

const fetchCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 20_000;

async function fetchJsonWithRetry(
  url: string,
  timeoutMs = 15_000,
): Promise<{ json: unknown; rawText: string; status: number }> {
  const now = Date.now();
  const cached = fetchCache.get(url);
  if (cached && cached.expiresAt > now) {
    return {
      json: JSON.parse(cached.body),
      rawText: cached.body,
      status: 200,
    };
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "MintwardSecurityAudit/1.0",
        },
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);
      const text = await res.text();
      if (res.status === 429 && attempt < 2) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
        continue;
      }
      if (!res.ok) {
        throw new Error(`Upstream data provider returned HTTP ${res.status}.`);
      }
      const parsed = JSON.parse(text);
      fetchCache.set(url, { expiresAt: Date.now() + CACHE_TTL_MS, body: text });
      return { json: parsed, rawText: text, status: res.status };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Unable to reach upstream token data source.");
}

function toBool(v: unknown): boolean {
  return v === "1" || v === 1 || v === true;
}

function toNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseGoPlusSecurity(
  rawRecord: Record<string, unknown>,
): { security: ContractSecuritySummary; holders: HolderSummary } {
  const tokenName = sanitizeDisplayText(
    String(rawRecord.token_name ?? ""),
    "Unknown Token",
  );
  const tokenSymbol = sanitizeDisplayText(
    String(rawRecord.token_symbol ?? ""),
    "TOKEN",
  );
  const isHoneypot = toBool(rawRecord.is_honeypot);
  const buyTaxPct = Math.max(0, toNum(rawRecord.buy_tax, 0) * 100);
  const sellTaxPct = Math.max(0, toNum(rawRecord.sell_tax, 0) * 100);
  const isOpenSource = toBool(rawRecord.is_open_source);
  const isProxy = toBool(rawRecord.is_proxy);
  const isMintable = toBool(rawRecord.is_mintable);
  const hiddenOwner = toBool(rawRecord.hidden_owner);
  const selfDestruct = toBool(rawRecord.selfdestruct);
  const isBlacklisted = toBool(rawRecord.is_blacklisted);
  const transferPausable = toBool(rawRecord.transfer_pausable);
  const slippageModifiable = toBool(rawRecord.slippage_modifiable);
  const tradingCooldown = toBool(rawRecord.trading_cooldown);
  const cannotBuy = toBool(rawRecord.cannot_buy);
  const cannotSellAll = toBool(rawRecord.cannot_sell_all);
  const trustList = toBool(rawRecord.trust_list);
  const ownerPercent = Math.max(0, toNum(rawRecord.owner_percent, 0) * 100);
  const creatorPercent = Math.max(0, toNum(rawRecord.creator_percent, 0) * 100);
  const ownerAddress = String(rawRecord.owner_address ?? "");
  const creatorAddress = String(rawRecord.creator_address ?? "");
  const totalSupply = String(rawRecord.total_supply ?? "0");

  const flags: SecurityFlag[] = [
    {
      id: "honeypot",
      label: "Honeypot Simulation",
      status: isHoneypot ? "risk" : "pass",
      valueText: isHoneypot ? "Detected" : "Clear",
      detail: isHoneypot
        ? "Sell execution is blocked or severely trapped."
        : "Buy and sell transfers simulate normally.",
    },
    {
      id: "opensource",
      label: "Verified Source Code",
      status: isOpenSource ? "pass" : "risk",
      valueText: isOpenSource ? "Verified" : "Unverified",
      detail: isOpenSource
        ? "Contract source code is publicly verified on chain."
        : "Bytecode lacks verified public source.",
    },
    {
      id: "taxes",
      label: "Buy and Sell Tax",
      status:
        buyTaxPct > 10 || sellTaxPct > 10
          ? "risk"
          : buyTaxPct > 2 || sellTaxPct > 2
            ? "warn"
            : "pass",
      valueText: `${buyTaxPct.toFixed(1)}% / ${sellTaxPct.toFixed(1)}%`,
      detail:
        buyTaxPct === 0 && sellTaxPct === 0
          ? "Zero transfer fees detected on swaps."
          : "Swap taxes apply on token trades.",
    },
    {
      id: "proxy",
      label: "Upgradeable Proxy",
      status: isProxy ? (trustList ? "info" : "warn") : "pass",
      valueText: isProxy ? "Proxy Detected" : "Immutable",
      detail: isProxy
        ? "Implementation logic can be upgraded by admin keys."
        : "No delegate proxy upgrade path detected.",
    },
    {
      id: "mintable",
      label: "Mint Authority",
      status: isMintable ? (trustList ? "info" : "warn") : "pass",
      valueText: isMintable ? "Mintable" : "Fixed Supply",
      detail: isMintable
        ? "Authorized roles can mint additional tokens."
        : "No external mint function flagged.",
    },
    {
      id: "hiddenowner",
      label: "Hidden Owner",
      status: hiddenOwner ? "risk" : "pass",
      valueText: hiddenOwner ? "Flagged" : "None",
      detail: hiddenOwner
        ? "Contract retains hidden privilege after renouncing."
        : "No hidden owner pattern detected.",
    },
    {
      id: "selfdestruct",
      label: "Self Destruct",
      status: selfDestruct ? "risk" : "pass",
      valueText: selfDestruct ? "Present" : "None",
      detail: selfDestruct
        ? "Contract can destroy itself and erase state."
        : "No self destruct opcode flagged.",
    },
    {
      id: "pausable",
      label: "Transfer Pausable",
      status: transferPausable ? (trustList ? "info" : "warn") : "pass",
      valueText: transferPausable ? "Pausable" : "Always Active",
      detail: transferPausable
        ? "Admin can pause token transfers across wallets."
        : "Transfers cannot be globally halted.",
    },
    {
      id: "blacklist",
      label: "Wallet Blacklist",
      status: isBlacklisted ? (trustList ? "info" : "warn") : "pass",
      valueText: isBlacklisted ? "Supported" : "None",
      detail: isBlacklisted
        ? "Specific addresses can be restricted from moving funds."
        : "No blacklist function detected.",
    },
    {
      id: "slippage",
      label: "Modifiable Tax",
      status: slippageModifiable ? "warn" : "pass",
      valueText: slippageModifiable ? "Modifiable" : "Locked",
      detail: slippageModifiable
        ? "Owner can alter swap fee rates after deployment."
        : "Fee parameters cannot be arbitrarily raised.",
    },
    {
      id: "cooldown",
      label: "Trading Cooldown",
      status: tradingCooldown ? "warn" : "pass",
      valueText: tradingCooldown ? "Enabled" : "None",
      detail: tradingCooldown
        ? "Time lock applies between consecutive swaps."
        : "No artificial cooldown between trades.",
    },
    {
      id: "sellability",
      label: "Full Sell Capability",
      status: cannotBuy || cannotSellAll ? "risk" : "pass",
      valueText: cannotBuy || cannotSellAll ? "Restricted" : "Unrestricted",
      detail:
        cannotBuy || cannotSellAll
          ? "Token restricts full buy or sell exit orders."
          : "Holders can enter and exit full balances.",
    },
  ];

  const rawHolders = Array.isArray(rawRecord.holders)
    ? (rawRecord.holders as Record<string, unknown>[])
    : [];
  const topHolders: HolderEntry[] = rawHolders.slice(0, 10).map((h) => ({
    address: String(h.address ?? ""),
    tag: sanitizeDisplayText(String(h.tag ?? ""), "Wallet"),
    percent: Math.max(0, toNum(h.percent, 0) * 100),
    balance: String(h.balance ?? "0"),
    isContract: toBool(h.is_contract),
    isLocked: toBool(h.is_locked),
  }));

  const top10Percent = topHolders.reduce((sum, h) => sum + h.percent, 0);

  const rawLpHolders = Array.isArray(rawRecord.lp_holders)
    ? (rawRecord.lp_holders as Record<string, unknown>[])
    : [];
  const lockedLpPercent = rawLpHolders.reduce((sum, lp) => {
    const locked = toBool(lp.is_locked);
    return sum + (locked ? Math.max(0, toNum(lp.percent, 0) * 100) : 0);
  }, 0);

  const security: ContractSecuritySummary = {
    tokenName,
    tokenSymbol,
    isHoneypot,
    buyTaxPct,
    sellTaxPct,
    isOpenSource,
    isProxy,
    isMintable,
    hiddenOwner,
    selfDestruct,
    isBlacklisted,
    transferPausable,
    slippageModifiable,
    tradingCooldown,
    cannotBuy,
    cannotSellAll,
    ownerAddress,
    creatorAddress,
    ownerPercent,
    creatorPercent,
    trustList,
    totalSupply,
    flags,
  };

  const holders: HolderSummary = {
    holderCount: Math.max(0, Math.round(toNum(rawRecord.holder_count, 0))),
    creatorPercent,
    ownerPercent,
    top10Percent: Math.min(100, Number(top10Percent.toFixed(2))),
    lpHolderCount: Math.max(0, Math.round(toNum(rawRecord.lp_holder_count, 0))),
    lockedLpPercent: Math.min(100, Number(lockedLpPercent.toFixed(2))),
    topHolders,
  };

  return { security, holders };
}

function parseDexScreenerLiquidity(
  pairsRaw: unknown,
  chainDexSlug: string,
): { liquidity: LiquiditySummary; tokenName?: string; tokenSymbol?: string } {
  const allPairs = Array.isArray(pairsRaw)
    ? (pairsRaw as Record<string, unknown>[])
    : [];

  const chainPairs = allPairs.filter(
    (p) => String(p.chainId ?? "").toLowerCase() === chainDexSlug.toLowerCase(),
  );
  const selected = chainPairs.length > 0 ? chainPairs : allPairs;

  const normalized: DexPairSummary[] = selected
    .map((p) => {
      const base = (p.baseToken ?? {}) as Record<string, unknown>;
      const quote = (p.quoteToken ?? {}) as Record<string, unknown>;
      const liq = (p.liquidity ?? {}) as Record<string, unknown>;
      const vol = (p.volume ?? {}) as Record<string, unknown>;
      const change = (p.priceChange ?? {}) as Record<string, unknown>;
      const txns = (p.txns ?? {}) as Record<string, unknown>;
      const h24 = (txns.h24 ?? {}) as Record<string, unknown>;
      return {
        dexName: formatDexName(String(p.dexId ?? "DEX")),
        pairAddress: String(p.pairAddress ?? ""),
        baseSymbol: sanitizeDisplayText(String(base.symbol ?? "TOKEN"), "TOKEN"),
        quoteSymbol: sanitizeDisplayText(String(quote.symbol ?? "USD"), "USD"),
        priceUsd: toNum(p.priceUsd, 0),
        liquidityUsd: toNum(liq.usd, 0),
        volume24hUsd: toNum(vol.h24, 0),
        priceChange24hPct: toNum(change.h24, 0),
        buys24h: Math.max(0, Math.round(toNum(h24.buys, 0))),
        sells24h: Math.max(0, Math.round(toNum(h24.sells, 0))),
        fdvUsd: toNum(p.fdv, 0),
        marketCapUsd: toNum(p.marketCap, 0),
        pairCreatedAt: p.pairCreatedAt ? toNum(p.pairCreatedAt, 0) : null,
      };
    })
    .sort((a, b) => b.liquidityUsd - a.liquidityUsd);

  const primary = normalized[0];
  const totalLiquidityUsd = normalized.reduce((s, p) => s + p.liquidityUsd, 0);
  const volume24hUsd = normalized.reduce((s, p) => s + p.volume24hUsd, 0);
  const buys24h = normalized.reduce((s, p) => s + p.buys24h, 0);
  const sells24h = normalized.reduce((s, p) => s + p.sells24h, 0);
  const totalTx = buys24h + sells24h;
  const buySharePct = totalTx > 0 ? Number(((buys24h / totalTx) * 100).toFixed(1)) : 50;

  const firstRaw = selected[0] as Record<string, unknown> | undefined;
  const firstBase = (firstRaw?.baseToken ?? {}) as Record<string, unknown>;

  return {
    tokenName: firstBase.name ? sanitizeDisplayText(String(firstBase.name)) : undefined,
    tokenSymbol: firstBase.symbol ? sanitizeDisplayText(String(firstBase.symbol)) : undefined,
    liquidity: {
      topVenue: primary?.dexName ?? "No Active Pool",
      primaryPairLabel: primary
        ? `${primary.baseSymbol} / ${primary.quoteSymbol}`
        : "No Pool",
      primaryLiquidityUsd: primary?.liquidityUsd ?? 0,
      totalLiquidityUsd,
      poolCount: normalized.length,
      volume24hUsd,
      priceUsd: primary?.priceUsd ?? 0,
      priceChange24hPct: primary?.priceChange24hPct ?? 0,
      fdvUsd: primary?.fdvUsd ?? 0,
      marketCapUsd: primary?.marketCapUsd || primary?.fdvUsd || 0,
      buys24h,
      sells24h,
      buySharePct,
      pairs: normalized.slice(0, 8),
    },
  };
}

function computeScores(
  security: ContractSecuritySummary | null,
  liquidity: LiquiditySummary | null,
  holders: HolderSummary | null,
): { radar: RadarScores; safetyScore: number; grade: SafetyGrade } {
  let contractSafety = 78;
  let taxFairness = 85;
  let ownershipHygiene = 80;
  let holderSpread = 75;
  let marketLiquidity = 75;

  if (security) {
    contractSafety = 100;
    if (security.isHoneypot) contractSafety -= 85;
    if (!security.isOpenSource) contractSafety -= 35;
    if (security.selfDestruct) contractSafety -= 30;
    if (security.cannotBuy || security.cannotSellAll) contractSafety -= 40;
    if (security.tradingCooldown) contractSafety -= 10;
    contractSafety = Math.max(5, Math.min(100, contractSafety));

    taxFairness = 100;
    const totalTax = security.buyTaxPct + security.sellTaxPct;
    if (totalTax > 25) taxFairness -= 70;
    else if (totalTax > 10) taxFairness -= 40;
    else if (totalTax > 4) taxFairness -= 20;
    else if (totalTax > 0) taxFairness -= 8;
    if (security.slippageModifiable) taxFairness -= 15;
    taxFairness = Math.max(5, Math.min(100, taxFairness));

    ownershipHygiene = 100;
    if (security.hiddenOwner) ownershipHygiene -= 45;
    if (security.isProxy && !security.trustList) ownershipHygiene -= 18;
    if (security.isProxy && security.trustList) ownershipHygiene -= 6;
    if (security.isMintable && !security.trustList) ownershipHygiene -= 18;
    if (security.transferPausable && !security.trustList) ownershipHygiene -= 12;
    if (security.isBlacklisted && !security.trustList) ownershipHygiene -= 12;
    if (security.ownerPercent > 20) ownershipHygiene -= 20;
    ownershipHygiene = Math.max(5, Math.min(100, ownershipHygiene));
  }

  if (holders) {
    holderSpread = 100;
    if (holders.holderCount < 100) holderSpread -= 40;
    else if (holders.holderCount < 1_000) holderSpread -= 20;
    else if (holders.holderCount < 5_000) holderSpread -= 8;
    if (holders.top10Percent > 80) holderSpread -= 30;
    else if (holders.top10Percent > 60) holderSpread -= 16;
    else if (holders.top10Percent > 40) holderSpread -= 6;
    if (holders.creatorPercent > 15) holderSpread -= 18;
    holderSpread = Math.max(8, Math.min(100, holderSpread));
  }

  if (liquidity) {
    if (liquidity.totalLiquidityUsd >= 10_000_000) marketLiquidity = 98;
    else if (liquidity.totalLiquidityUsd >= 1_000_000) marketLiquidity = 90;
    else if (liquidity.totalLiquidityUsd >= 250_000) marketLiquidity = 78;
    else if (liquidity.totalLiquidityUsd >= 50_000) marketLiquidity = 62;
    else if (liquidity.totalLiquidityUsd >= 10_000) marketLiquidity = 42;
    else if (liquidity.totalLiquidityUsd > 0) marketLiquidity = 24;
    else marketLiquidity = 10;

    if (liquidity.volume24hUsd >= 1_000_000) {
      marketLiquidity = Math.min(100, marketLiquidity + 2);
    }
  }

  const radar: RadarScores = {
    contractSafety: Math.round(contractSafety),
    taxFairness: Math.round(taxFairness),
    ownershipHygiene: Math.round(ownershipHygiene),
    holderSpread: Math.round(holderSpread),
    marketLiquidity: Math.round(marketLiquidity),
  };

  let weighted =
    radar.contractSafety * 0.28 +
    radar.taxFairness * 0.18 +
    radar.ownershipHygiene * 0.18 +
    radar.holderSpread * 0.16 +
    radar.marketLiquidity * 0.2;

  if (security?.isHoneypot) {
    weighted = Math.min(weighted, 18);
  }

  const safetyScore = Math.max(1, Math.min(100, Math.round(weighted)));
  let grade: SafetyGrade = "Strong";
  if (safetyScore < 40) grade = "Critical";
  else if (safetyScore < 65) grade = "Elevated Risk";
  else if (safetyScore < 82) grade = "Cautious";

  return { radar, safetyScore, grade };
}

export async function runTokenAudit(input: {
  chainId: ChainId;
  address: string;
  auditMode: AuditMode;
}): Promise<SignedAuditEnvelope> {
  const chain = getChainById(input.chainId);
  if (!chain) {
    throw new Error("Selected blockchain network is not supported.");
  }
  const normalizedAddress = input.address.trim().toLowerCase();
  const creds = primusCredentials();
  const appMode: "live" | "preview" = creds.live ? "live" : "preview";

  const needsGoPlus =
    input.auditMode === "full" ||
    input.auditMode === "security" ||
    input.auditMode === "holders";
  const needsDex =
    input.auditMode === "full" || input.auditMode === "liquidity";

  const goPlusUrl = `https://api.gopluslabs.io/api/v1/token_security/${chain.id}?contract_addresses=${normalizedAddress}`;
  const dexUrl = `https://api.dexscreener.com/latest/dex/tokens/${normalizedAddress}`;

  const sources: SourceProofRecord[] = [];
  let security: ContractSecuritySummary | null = null;
  let holders: HolderSummary | null = null;
  let liquidity: LiquiditySummary | null = null;
  let tokenName = "Unknown Token";
  let tokenSymbol = "TOKEN";

  const goPlusTask = needsGoPlus
    ? (async () => {
        if (creds.live) {
          const att = await attestSourceUrl({
            source: "goplus",
            sourceLabel: "GoPlus Security Registry",
            url: goPlusUrl,
            parsePath: "$.result",
          });
          return {
            proof: att.proof,
            resultMap: (att.revealedJson ?? {}) as Record<string, unknown>,
          };
        }
        const fetched = await fetchJsonWithRetry(goPlusUrl);
        const parsed = (fetched.json ?? {}) as Record<string, unknown>;
        return {
          proof: {
            source: "goplus" as const,
            sourceLabel: "GoPlus Security Registry",
            url: goPlusUrl,
            fetchedAt: new Date().toISOString(),
            httpStatus: fetched.status,
            responseSha256: sha256Hex(fetched.rawText),
            mode: "preview" as const,
            primusVerified: false,
          },
          resultMap: (parsed.result ?? {}) as Record<string, unknown>,
        };
      })()
    : Promise.resolve(null);

  const dexTask = needsDex
    ? (async () => {
        if (creds.live) {
          const att = await attestSourceUrl({
            source: "dexscreener",
            sourceLabel: "DexScreener Market Feed",
            url: dexUrl,
            parsePath: "$.pairs",
          });
          return {
            proof: att.proof,
            pairsRaw: att.revealedJson,
          };
        }
        const fetched = await fetchJsonWithRetry(dexUrl);
        const parsed = (fetched.json ?? {}) as Record<string, unknown>;
        return {
          proof: {
            source: "dexscreener" as const,
            sourceLabel: "DexScreener Market Feed",
            url: dexUrl,
            fetchedAt: new Date().toISOString(),
            httpStatus: fetched.status,
            responseSha256: sha256Hex(fetched.rawText),
            mode: "preview" as const,
            primusVerified: false,
          },
          pairsRaw: parsed.pairs ?? [],
        };
      })()
    : Promise.resolve(null);

  const [goPlusOut, dexOut] = await Promise.all([goPlusTask, dexTask]);

  if (goPlusOut) {
    sources.push(goPlusOut.proof);
    const resultMap = goPlusOut.resultMap;
    const tokenKey =
      Object.keys(resultMap).find(
        (k) => k.toLowerCase() === normalizedAddress,
      ) ?? Object.keys(resultMap)[0];
    const tokenRecord = tokenKey
      ? (resultMap[tokenKey] as Record<string, unknown>)
      : null;

    if (!tokenRecord || Object.keys(tokenRecord).length === 0) {
      throw new Error(
        `No token contract record was found on ${chain.name} for that address.`,
      );
    }

    const parsedGoPlus = parseGoPlusSecurity(tokenRecord);
    if (input.auditMode === "full" || input.auditMode === "security") {
      security = parsedGoPlus.security;
    }
    if (input.auditMode === "full" || input.auditMode === "holders") {
      holders = parsedGoPlus.holders;
    }
    tokenName = parsedGoPlus.security.tokenName;
    tokenSymbol = parsedGoPlus.security.tokenSymbol;
  }

  if (dexOut) {
    sources.push(dexOut.proof);
    const parsedDex = parseDexScreenerLiquidity(dexOut.pairsRaw, chain.dexSlug);
    liquidity = parsedDex.liquidity;
    if (tokenName === "Unknown Token" && parsedDex.tokenName) {
      tokenName = parsedDex.tokenName;
    }
    if (tokenSymbol === "TOKEN" && parsedDex.tokenSymbol) {
      tokenSymbol = parsedDex.tokenSymbol;
    }
  }

  const { radar, safetyScore, grade } = computeScores(
    security,
    liquidity,
    holders,
  );

  const payload: AuditReceiptPayload = {
    id: generateReceiptId(),
    version: "1.0",
    createdAt: new Date().toISOString(),
    mode: appMode,
    auditMode: input.auditMode,
    chainId: chain.id,
    chainName: chain.name,
    address: normalizedAddress,
    tokenName,
    tokenSymbol,
    safetyScore,
    grade,
    radar,
    security,
    liquidity,
    holders,
    sources,
  };

  const payloadHash = sha256Hex(canonicalJson(payload));
  const signature = signPayloadHash(payloadHash);

  return {
    payload,
    payloadHash,
    signature,
    signatureScheme:
      appMode === "live" ? "primus_zktls_and_hmac" : "preview_hmac_sha256",
  };
}
