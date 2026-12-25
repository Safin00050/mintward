import type { AuditMode, ChainConfig, ChainId, TokenPreset } from "./types";

export const SUPPORTED_CHAINS: ChainConfig[] = [
  {
    id: "1",
    name: "Ethereum",
    shortName: "ETH",
    dexSlug: "ethereum",
    explorerBase: "https://etherscan.io/token/",
    nativeSymbol: "ETH",
  },
  {
    id: "8453",
    name: "Base",
    shortName: "BASE",
    dexSlug: "base",
    explorerBase: "https://basescan.org/token/",
    nativeSymbol: "ETH",
  },
  {
    id: "42161",
    name: "Arbitrum",
    shortName: "ARB",
    dexSlug: "arbitrum",
    explorerBase: "https://arbiscan.io/token/",
    nativeSymbol: "ETH",
  },
  {
    id: "56",
    name: "BNB Smart Chain",
    shortName: "BSC",
    dexSlug: "bsc",
    explorerBase: "https://bscscan.com/token/",
    nativeSymbol: "BNB",
  },
  {
    id: "137",
    name: "Polygon",
    shortName: "POL",
    dexSlug: "polygon",
    explorerBase: "https://polygonscan.com/token/",
    nativeSymbol: "POL",
  },
  {
    id: "10",
    name: "Optimism",
    shortName: "OP",
    dexSlug: "optimism",
    explorerBase: "https://optimistic.etherscan.io/token/",
    nativeSymbol: "ETH",
  },
];

export const TOKEN_PRESETS: TokenPreset[] = [
  {
    symbol: "USDC",
    name: "USD Coin",
    chainId: "1",
    address: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    category: "Stablecoin",
  },
  {
    symbol: "UNI",
    name: "Uniswap",
    chainId: "1",
    address: "0x1f9840a85d5af5bf1d1762f925bdaddc4201f984",
    category: "DeFi Governance",
  },
  {
    symbol: "PEPE",
    name: "Pepe",
    chainId: "1",
    address: "0x6982508145454ce325ddbe47a25d4ec3d2311933",
    category: "Community Token",
  },
  {
    symbol: "AERO",
    name: "Aerodrome",
    chainId: "8453",
    address: "0x940181a94a35a4569e4529a3cdfb74e38fd98631",
    category: "Base Liquidity",
  },
  {
    symbol: "ARB",
    name: "Arbitrum",
    chainId: "42161",
    address: "0x912ce59144191c1204e64559fe8253a0e49e6548",
    category: "Layer 2 Token",
  },
  {
    symbol: "CAKE",
    name: "PancakeSwap",
    chainId: "56",
    address: "0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82",
    category: "DEX Protocol",
  },
];

export const AUDIT_MODES: {
  id: AuditMode;
  title: string;
  subtitle: string;
  sourcesLabel: string;
}[] = [
  {
    id: "full",
    title: "Full Dual Source Audit",
    subtitle: "Contract safety, live DEX depth, holder spread, and 5 axis radar",
    sourcesLabel: "GoPlus + DexScreener",
  },
  {
    id: "security",
    title: "Contract Security Audit",
    subtitle: "Honeypot test, buy and sell tax, proxy, mint, and owner controls",
    sourcesLabel: "GoPlus Security",
  },
  {
    id: "liquidity",
    title: "Live DEX Liquidity Proof",
    subtitle: "Top pools, USD depth, 24h volume, price movement, and order flow",
    sourcesLabel: "DexScreener Live",
  },
  {
    id: "holders",
    title: "Holder Concentration Audit",
    subtitle: "Top 10 wallets, creator balance, LP holder count, and locked LP",
    sourcesLabel: "GoPlus Security",
  },
];

export function getChainById(chainId: string): ChainConfig | undefined {
  return SUPPORTED_CHAINS.find((c) => c.id === chainId);
}

export function isValidChainId(value: string): value is ChainId {
  return SUPPORTED_CHAINS.some((c) => c.id === value);
}

export function isValidEvmAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address.trim());
}

/**
 * Removes any hyphen, en dash, em dash, or underscore from user visible strings
 * so external API slugs or tags never introduce dashes or underscores in the UI.
 */
export function sanitizeDisplayText(input: string, fallback = "Not Listed"): string {
  const cleaned = String(input ?? "")
    .replace(/[\u2013\u2014_\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || fallback;
}

export function formatDexName(raw: string): string {
  const cleaned = sanitizeDisplayText(raw, "DEX Pool");
  return cleaned
    .split(" ")
    .map((word) => {
      if (word.toLowerCase() === "uniswap") return "Uniswap";
      if (word.toLowerCase() === "pancakeswap") return "PancakeSwap";
      if (word.toLowerCase() === "sushiswap") return "SushiSwap";
      if (word.toLowerCase() === "quickswap") return "QuickSwap";
      if (word.toLowerCase() === "aerodrome") return "Aerodrome";
      if (word.toLowerCase() === "velodrome") return "Velodrome";
      if (word.toLowerCase() === "camelot") return "Camelot";
      if (word.toLowerCase() === "curve") return "Curve";
      if (word.toLowerCase() === "balancer") return "Balancer";
      if (/^v\d+$/i.test(word)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function shortenAddress(address: string): string {
  if (!address || address.length < 12) return sanitizeDisplayText(address, "None");
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatUsd(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "$0.00";
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value >= 0.0001) return `$${value.toFixed(5)}`;
  return `$${value.toFixed(8)}`;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function formatPercent(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "0.00%";
  const safe = Math.abs(value);
  return `${safe.toFixed(digits)}%`;
}

export function formatMovement(pct: number): {
  text: string;
  direction: "up" | "down" | "flat";
} {
  if (!Number.isFinite(pct) || Math.abs(pct) < 0.01) {
    return { text: "Flat 0.00%", direction: "flat" };
  }
  if (pct > 0) {
    return { text: `Up ${pct.toFixed(2)}%`, direction: "up" };
  }
  return { text: `Down ${Math.abs(pct).toFixed(2)}%`, direction: "down" };
}

export function formatDisplayDate(isoOrMs: string | number): string {
  const date = typeof isoOrMs === "number" ? new Date(isoOrMs) : new Date(isoOrMs);
  if (Number.isNaN(date.getTime())) return "Just Now";
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const month = months[date.getUTCMonth()];
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  return `${month} ${day}, ${year} at ${hh}:${mm} UTC`;
}
