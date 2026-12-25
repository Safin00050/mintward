import { sha256Hex } from "./hmac";
import { primusCredentials } from "./secrets";
import type {
  PrimusAttestationRecord,
  SourceEndpointId,
  SourceProofRecord,
} from "./types";

type PrimusClient = {
  init: (
    appId: string,
    appSecret?: string,
    modeOrOptions?:
      | "auto"
      | "native"
      | "wasm"
      | {
          backend?: "auto" | "native" | "wasm";
          concurrency?: number;
          logLevel?: "debug" | "info" | "perf" | "error";
        },
  ) => Promise<unknown>;
  generateRequestParams: (
    request: {
      url: string;
      method: string;
      header: Record<string, string>;
      body: string;
    },
    responseResolves: { keyName: string; parsePath: string; parseType?: string }[],
    options?: { sslCipher?: string },
  ) => {
    setAttMode: (mode: { algorithmType: "proxytls"; resultType?: "plain" }) => void;
    setSslCipher: (cipher: string) => void;
  };
  startAttestation: (
    request: unknown,
    options?: { timeout?: number; proveLargeData?: boolean },
  ) => Promise<Record<string, unknown>>;
  verifyAttestation: (attestation: Record<string, unknown>) => boolean;
  close: () => Promise<void>;
};

let clientPromise: Promise<PrimusClient> | null = null;

async function loadClient(): Promise<PrimusClient> {
  const creds = primusCredentials();
  if (!creds.live || !creds.appId || !creds.appSecret) {
    throw new Error("Primus credentials are not configured.");
  }
  if (!clientPromise) {
    clientPromise = (async () => {
      const mod = (await import("@primuslabs/zktls-core-sdk")) as {
        PrimusCoreTLS: new () => PrimusClient;
      };
      const client = new mod.PrimusCoreTLS();
      await client.init(creds.appId!, creds.appSecret!, {
        backend: "wasm",
        concurrency: 2,
        logLevel: "error",
      });
      return client;
    })().catch((error) => {
      clientPromise = null;
      throw error;
    });
  }
  return clientPromise;
}

function asStringField(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asAttestation(raw: Record<string, unknown>): PrimusAttestationRecord {
  const request = (raw.request ?? {}) as Record<string, unknown>;
  const resolves = Array.isArray(raw.reponseResolve)
    ? raw.reponseResolve.map((item) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        return {
          keyName: asStringField(rec.keyName),
          parseType: asStringField(rec.parseType),
          parsePath: asStringField(rec.parsePath),
        };
      })
    : [];
  const attestors = Array.isArray(raw.attestors)
    ? raw.attestors.map((item) => {
        const rec = (item ?? {}) as Record<string, unknown>;
        return {
          attestorAddr: String(rec.attestorAddr ?? ""),
          url: String(rec.url ?? ""),
        };
      })
    : [];
  return {
    recipient: String(raw.recipient ?? ""),
    timestamp: Number(raw.timestamp ?? 0),
    data: typeof raw.data === "string" ? raw.data : JSON.stringify(raw.data ?? {}),
    signatures: Array.isArray(raw.signatures)
      ? raw.signatures.map((item) => String(item))
      : [],
    attestors,
    requestUrl: String(request.url ?? ""),
    requestMethod: String(request.method ?? "GET"),
    request: {
      url: asStringField(request.url),
      header: asStringField(request.header),
      method: asStringField(request.method, "GET"),
      body: asStringField(request.body),
    },
    reponseResolve: resolves,
    attConditions: asStringField(raw.attConditions),
    additionParams: asStringField(raw.additionParams),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function attestSourceUrl(options: {
  source: SourceEndpointId;
  sourceLabel: string;
  url: string;
  parsePath: string;
}): Promise<{ proof: SourceProofRecord; revealedJson: unknown }> {
  const client = await loadClient();
  const request = {
    url: options.url,
    method: "GET",
    header: { Accept: "application/json" },
    body: "",
  };
  const responseResolves = [
    { keyName: "payload", parsePath: options.parsePath, parseType: "json" },
  ];

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const attRequest = client.generateRequestParams(request, responseResolves, {
        sslCipher: "ECDHE-RSA-AES128-GCM-SHA256",
      });
      attRequest.setAttMode({ algorithmType: "proxytls", resultType: "plain" });
      attRequest.setSslCipher("ECDHE-RSA-AES128-GCM-SHA256");

      const raw = await client.startAttestation(attRequest, {
        timeout: 90_000,
        proveLargeData: false,
      });

      const verified = client.verifyAttestation(raw);
      if (!verified) {
        throw new Error(`Primus signature check failed for ${options.sourceLabel}.`);
      }

      const attestation = asAttestation(raw);
      const parsedOuter = JSON.parse(attestation.data) as Record<string, unknown>;
      const rawPayload = parsedOuter.payload;
      const revealedJson =
        typeof rawPayload === "string" ? JSON.parse(rawPayload) : rawPayload;

      return {
        revealedJson,
        proof: {
          source: options.source,
          sourceLabel: options.sourceLabel,
          url: options.url,
          fetchedAt: new Date().toISOString(),
          httpStatus: 200,
          responseSha256: sha256Hex(attestation.data),
          mode: "live",
          primusVerified: true,
          attestation,
        },
      };
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        await sleep(750 * (attempt + 1));
      }
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error(`Primus attestation failed for ${options.sourceLabel}.`);
}

export async function verifyPrimusRecord(
  attestation: PrimusAttestationRecord,
): Promise<boolean> {
  const creds = primusCredentials();
  if (!creds.live) return false;
  if (
    !Array.isArray(attestation.signatures) ||
    attestation.signatures.length === 0 ||
    !Array.isArray(attestation.reponseResolve) ||
    typeof attestation.attConditions !== "string" ||
    typeof attestation.additionParams !== "string" ||
    !attestation.request ||
    typeof attestation.request !== "object"
  ) {
    return false;
  }
  const client = await loadClient();
  try {
    return client.verifyAttestation({
      recipient: attestation.recipient,
      request: {
        url: attestation.request.url,
        header: attestation.request.header,
        method: attestation.request.method,
        body: attestation.request.body,
      },
      reponseResolve: attestation.reponseResolve,
      data: attestation.data,
      attConditions: attestation.attConditions,
      timestamp: attestation.timestamp,
      additionParams: attestation.additionParams,
      attestors: attestation.attestors,
      signatures: attestation.signatures,
    });
  } catch {
    return false;
  }
}
