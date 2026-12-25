import type { SignedAuditEnvelope } from "./types";

const RECENT_KEY = "mintward_recent_audits_v1";
const SESSION_KEY = "mintward_user_session_v1";

export interface UserSession {
  provider: string;
  kind: "wallet" | "social";
  identifier: string;
  displayLabel: string;
  signedInAt: string;
}

export interface RecentAuditItem {
  id: string;
  tokenName: string;
  tokenSymbol: string;
  chainName: string;
  chainId: string;
  address: string;
  safetyScore: number;
  grade: string;
  createdAt: string;
  encoded: string;
}

export function encodeEnvelopeToFragment(envelope: SignedAuditEnvelope): string {
  const json = JSON.stringify(envelope);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeEnvelopeFromFragment(
  encoded: string,
): SignedAuditEnvelope | null {
  try {
    const clean = encoded.trim().replace(/-/g, "+").replace(/_/g, "/");
    const pad = clean.length % 4 === 0 ? "" : "=".repeat(4 - (clean.length % 4));
    const binary = atob(clean + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as SignedAuditEnvelope;
    if (!parsed || !parsed.payload || !parsed.payloadHash || !parsed.signature) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveRecentAudit(envelope: SignedAuditEnvelope): RecentAuditItem[] {
  if (typeof window === "undefined") return [];
  const encoded = encodeEnvelopeToFragment(envelope);
  const item: RecentAuditItem = {
    id: envelope.payload.id,
    tokenName: envelope.payload.tokenName,
    tokenSymbol: envelope.payload.tokenSymbol,
    chainName: envelope.payload.chainName,
    chainId: envelope.payload.chainId,
    address: envelope.payload.address,
    safetyScore: envelope.payload.safetyScore,
    grade: envelope.payload.grade,
    createdAt: envelope.payload.createdAt,
    encoded,
  };
  const existing = loadRecentAudits().filter((r) => r.id !== item.id);
  const next = [item, ...existing].slice(0, 8);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota error
  }
  return next;
}

export function loadRecentAudits(): RecentAuditItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentAuditItem[]) : [];
  } catch {
    return [];
  }
}

export function loadUserSession(): UserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export function saveUserSession(session: UserSession): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event("mintward-session-change"));
  } catch {
    // ignore
  }
}

export function clearUserSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event("mintward-session-change"));
  } catch {
    // ignore
  }
}
