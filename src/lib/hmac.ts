import crypto from "crypto";
import { receiptTokenSecret } from "./secrets";

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map((item) => canonicalJson(item)).join(",") + "]";
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return (
    "{" +
    keys
      .map((key) => JSON.stringify(key) + ":" + canonicalJson(obj[key]))
      .join(",") +
    "}"
  );
}

export function signPayloadHash(payloadHash: string): string {
  return crypto
    .createHmac("sha256", receiptTokenSecret())
    .update(payloadHash, "utf8")
    .digest("hex");
}

export function verifyPayloadSignature(
  payloadHash: string,
  signature: string,
): boolean {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = signPayloadHash(payloadHash);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateReceiptId(): string {
  return "mw" + crypto.randomBytes(7).toString("hex");
}
