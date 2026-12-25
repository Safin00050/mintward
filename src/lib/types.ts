export type AuditMode = "full" | "security" | "liquidity" | "holders";

export type ChainId = "1" | "8453" | "42161" | "56" | "137" | "10";

export interface ChainConfig {
  id: ChainId;
  name: string;
  shortName: string;
  dexSlug: string;
  explorerBase: string;
  nativeSymbol: string;
}

export interface TokenPreset {
  symbol: string;
  name: string;
  chainId: ChainId;
  address: string;
  category: string;
}

export interface SecurityFlag {
  id: string;
  label: string;
  status: "pass" | "warn" | "risk" | "info";
  valueText: string;
  detail: string;
}

export interface ContractSecuritySummary {
  tokenName: string;
  tokenSymbol: string;
  isHoneypot: boolean;
  buyTaxPct: number;
  sellTaxPct: number;
  isOpenSource: boolean;
  isProxy: boolean;
  isMintable: boolean;
  hiddenOwner: boolean;
  selfDestruct: boolean;
  isBlacklisted: boolean;
  transferPausable: boolean;
  slippageModifiable: boolean;
  tradingCooldown: boolean;
  cannotBuy: boolean;
  cannotSellAll: boolean;
  ownerAddress: string;
  creatorAddress: string;
  ownerPercent: number;
  creatorPercent: number;
  trustList: boolean;
  totalSupply: string;
  flags: SecurityFlag[];
}

export interface DexPairSummary {
  dexName: string;
  pairAddress: string;
  baseSymbol: string;
  quoteSymbol: string;
  priceUsd: number;
  liquidityUsd: number;
  volume24hUsd: number;
  priceChange24hPct: number;
  buys24h: number;
  sells24h: number;
  fdvUsd: number;
  marketCapUsd: number;
  pairCreatedAt: number | null;
}

export interface LiquiditySummary {
  topVenue: string;
  primaryPairLabel: string;
  primaryLiquidityUsd: number;
  totalLiquidityUsd: number;
  poolCount: number;
  volume24hUsd: number;
  priceUsd: number;
  priceChange24hPct: number;
  fdvUsd: number;
  marketCapUsd: number;
  buys24h: number;
  sells24h: number;
  buySharePct: number;
  pairs: DexPairSummary[];
}

export interface HolderEntry {
  address: string;
  tag: string;
  percent: number;
  balance: string;
  isContract: boolean;
  isLocked: boolean;
}

export interface HolderSummary {
  holderCount: number;
  creatorPercent: number;
  ownerPercent: number;
  top10Percent: number;
  lpHolderCount: number;
  lockedLpPercent: number;
  topHolders: HolderEntry[];
}

export interface RadarScores {
  contractSafety: number;
  taxFairness: number;
  ownershipHygiene: number;
  holderSpread: number;
  marketLiquidity: number;
}

export type SafetyGrade = "Strong" | "Cautious" | "Elevated Risk" | "Critical";

export interface PrimusAttestationRecord {
  recipient: string;
  timestamp: number;
  data: string;
  signatures: string[];
  attestors: { attestorAddr: string; url: string }[];
  requestUrl: string;
  requestMethod: string;
  request: {
    url: string;
    header: string;
    method: string;
    body: string;
  };
  reponseResolve: { keyName: string; parseType: string; parsePath: string }[];
  attConditions: string;
  additionParams: string;
}

export type SourceEndpointId = "goplus" | "dexscreener";

export interface SourceProofRecord {
  source: SourceEndpointId;
  sourceLabel: string;
  url: string;
  fetchedAt: string;
  httpStatus: number;
  responseSha256: string;
  mode: "live" | "preview";
  primusVerified: boolean;
  attestation?: PrimusAttestationRecord;
}

export interface AuditReceiptPayload {
  id: string;
  version: "1.0";
  createdAt: string;
  mode: "live" | "preview";
  auditMode: AuditMode;
  chainId: ChainId;
  chainName: string;
  address: string;
  tokenName: string;
  tokenSymbol: string;
  safetyScore: number;
  grade: SafetyGrade;
  radar: RadarScores;
  security: ContractSecuritySummary | null;
  liquidity: LiquiditySummary | null;
  holders: HolderSummary | null;
  sources: SourceProofRecord[];
}

export interface SignedAuditEnvelope {
  payload: AuditReceiptPayload;
  payloadHash: string;
  signature: string;
  signatureScheme: "primus_zktls_and_hmac" | "preview_hmac_sha256";
}

export interface VerifyEnvelopeResult {
  valid: boolean;
  mode: "live" | "preview";
  hashMatches: boolean;
  hmacValid: boolean;
  primusChecks: {
    source: SourceEndpointId;
    sourceLabel: string;
    verified: boolean;
    reason: string;
  }[];
  summary: string;
  receiptId: string;
  tokenLabel: string;
  chainName: string;
  safetyScore: number;
  grade: SafetyGrade;
}
