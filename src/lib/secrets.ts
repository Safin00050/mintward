export interface PrimusCredentials {
  live: boolean;
  appId: string | null;
  appSecret: string | null;
}

/**
 * Mintward reads ONLY Mintward dedicated environment variables.
 * Never falls back to any older project credentials.
 */
export function primusCredentials(): PrimusCredentials {
  const appId = process.env.MINTWARD_PRIMUS_APP_ID?.trim() || null;
  const appSecret = process.env.MINTWARD_PRIMUS_APP_SECRET?.trim() || null;
  return {
    live: Boolean(appId && appSecret),
    appId,
    appSecret,
  };
}

export function receiptTokenSecret(): string {
  return (
    process.env.MINTWARD_TOKEN_SECRET?.trim() ||
    "mintward-preview-local-integrity-key-v1"
  );
}
