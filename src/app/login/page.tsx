"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { shortenAddress } from "@/lib/chains";
import {
  clearUserSession,
  loadUserSession,
  saveUserSession,
  type UserSession,
} from "@/lib/client-storage";

interface Eip1193Provider {
  isMetaMask?: boolean;
  isRabby?: boolean;
  isCoinbaseWallet?: boolean;
  isBitKeep?: boolean;
  isTrust?: boolean;
  isTrustWallet?: boolean;
  providers?: Eip1193Provider[];
  request: (args: { method: string }) => Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
    bitkeep?: { ethereum?: Eip1193Provider };
    trustwallet?: Eip1193Provider;
  }
}

interface WalletOption {
  id: string;
  name: string;
  logo: string;
  downloadUrl: string;
  detect: () => Eip1193Provider | null;
}

function getInjectedProviders(): Eip1193Provider[] {
  if (typeof window === "undefined") return [];
  const eth = window.ethereum;
  if (!eth) return [];
  if (Array.isArray(eth.providers) && eth.providers.length > 0) {
    return eth.providers;
  }
  return [eth];
}

const WALLETS: WalletOption[] = [
  {
    id: "metamask",
    name: "MetaMask",
    logo: "/wallets/metamask.svg",
    downloadUrl: "https://metamask.io/download/",
    detect: () =>
      getInjectedProviders().find((p) => p.isMetaMask && !p.isRabby) ?? null,
  },
  {
    id: "rabby",
    name: "Rabby Wallet",
    logo: "/wallets/rabby.svg",
    downloadUrl: "https://rabby.io/",
    detect: () => getInjectedProviders().find((p) => p.isRabby) ?? null,
  },
  {
    id: "coinbase",
    name: "Coinbase Wallet",
    logo: "/wallets/coinbase.png",
    downloadUrl: "https://www.coinbase.com/wallet/downloads",
    detect: () =>
      getInjectedProviders().find((p) => p.isCoinbaseWallet) ?? null,
  },
  {
    id: "bitget",
    name: "Bitget Wallet",
    logo: "/wallets/bitget.png",
    downloadUrl: "https://web3.bitget.com/en/wallet-download",
    detect: () =>
      window.bitkeep?.ethereum ??
      getInjectedProviders().find((p) => p.isBitKeep) ??
      null,
  },
  {
    id: "trust",
    name: "Trust Wallet",
    logo: "/wallets/trust.png",
    downloadUrl: "https://trustwallet.com/download",
    detect: () =>
      window.trustwallet ??
      getInjectedProviders().find((p) => p.isTrust || p.isTrustWallet) ??
      null,
  },
];

const SOCIAL_PROVIDERS = [
  {
    id: "discord",
    name: "Discord",
    logo: "/social/discord.svg",
    placeholder: "Enter Discord username or ID",
    prefix: "Discord",
  },
  {
    id: "gmail",
    name: "Gmail",
    logo: "/social/gmail.svg",
    placeholder: "Enter Gmail address",
    prefix: "Gmail",
  },
  {
    id: "x",
    name: "X",
    logo: "/social/x.svg",
    placeholder: "Enter X handle starting with @",
    prefix: "X",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [detectedMap, setDetectedMap] = useState<Record<string, boolean>>({});
  const [session, setSession] = useState<UserSession | null>(null);
  const [activeSocial, setActiveSocial] = useState<string>("discord");
  const [socialInput, setSocialInput] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const map: Record<string, boolean> = {};
    for (const w of WALLETS) {
      map[w.id] = Boolean(w.detect());
    }
    setDetectedMap(map);
    setSession(loadUserSession());
  }, []);

  async function handleWalletConnect(wallet: WalletOption) {
    setStatusMessage(null);
    const provider = wallet.detect();
    if (!provider) {
      window.open(wallet.downloadUrl, "_blank", "noopener,noreferrer");
      setStatusMessage(
        wallet.name +
          " extension was not detected in this browser. Opened the official download page.",
      );
      return;
    }

    try {
      const accounts = (await provider.request({
        method: "eth_requestAccounts",
      })) as string[];
      const addr = accounts?.[0];
      if (!addr) {
        setStatusMessage("No wallet account was returned by your extension.");
        return;
      }
      const next: UserSession = {
        provider: wallet.name,
        kind: "wallet",
        identifier: addr,
        displayLabel: shortenAddress(addr),
        signedInAt: new Date().toISOString(),
      };
      saveUserSession(next);
      setSession(next);
      setStatusMessage("Connected with " + wallet.name + ".");
    } catch {
      setStatusMessage(wallet.name + " connection request was cancelled.");
    }
  }

  function handleSocialSignIn(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = socialInput.trim();
    if (!cleaned) {
      setStatusMessage("Enter your username, email, or handle to continue.");
      return;
    }
    const provider =
      SOCIAL_PROVIDERS.find((p) => p.id === activeSocial) ?? SOCIAL_PROVIDERS[0];

    const display =
      provider.id === "x" && !cleaned.startsWith("@")
        ? "@" + cleaned
        : cleaned;

    const next: UserSession = {
      provider: provider.name,
      kind: "social",
      identifier: display,
      displayLabel: display,
      signedInAt: new Date().toISOString(),
    };
    saveUserSession(next);
    setSession(next);
    setSocialInput("");
    setStatusMessage("Signed in with " + provider.name + " as " + display + ".");
  }

  const currentSocial =
    SOCIAL_PROVIDERS.find((p) => p.id === activeSocial) ?? SOCIAL_PROVIDERS[0];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-3 rounded-3xl border border-neutral-900/15 bg-white/90 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F35613]/30 bg-[#F35613]/10 px-3.5 py-1 text-xs font-bold text-[#C93F08]">
          <Wallet className="h-3.5 w-3.5 text-[#F35613]" />
          <span>Local Workspace Identity</span>
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">
          Sign In with Wallet or Account
        </h1>
        <p className="text-base leading-relaxed text-neutral-700">
          Connect any supported Web3 browser wallet or sign in with your Discord
          ID, Gmail address, or X handle. Your session stays strictly local in
          your browser.
        </p>
      </div>

      {session && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-600/30 bg-emerald-50/95 p-5 shadow-xs backdrop-blur-md">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-[#0F8A5F]" />
            <div>
              <div className="font-display text-base font-bold text-neutral-950">
                Active Session: {session.displayLabel}
              </div>
              <div className="text-xs font-medium text-emerald-800">
                Signed in via {session.provider}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-xl border border-neutral-900/15 bg-[#F35613] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D9460A]"
            >
              Go to Token Inspector
            </button>
            <button
              type="button"
              onClick={() => {
                clearUserSession();
                setSession(null);
              }}
              className="rounded-xl border border-neutral-900/15 bg-white px-4 py-2 text-xs font-bold text-neutral-800 transition-colors hover:bg-neutral-100"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="rounded-2xl border border-neutral-900/15 bg-white/92 px-4 py-3 text-sm font-medium text-neutral-800 shadow-xs backdrop-blur-md">
          {statusMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Web3 Wallets */}
        <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-7">
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Web3 Wallets
          </h2>
          <p className="mt-1 text-sm text-neutral-700">
            Browser extensions are detected automatically. Missing wallets open
            their official install page for mobile or desktop.
          </p>

          <div className="mt-5 space-y-3">
            {WALLETS.map((wallet) => {
              const installed = Boolean(detectedMap[wallet.id]);
              return (
                <div
                  key={wallet.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-900/12 bg-[#F8F8F6] p-3.5 transition-colors hover:border-[#F35613]/45 hover:bg-white"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={wallet.logo}
                      alt={wallet.name}
                      className="h-9 w-9 rounded-xl border border-neutral-900/10 bg-white p-1 object-contain"
                    />
                    <div>
                      <div className="font-display text-sm font-bold text-neutral-950">
                        {wallet.name}
                      </div>
                      <div className="text-xs text-neutral-600">
                        {installed ? "Extension Detected" : "Not Installed"}
                      </div>
                    </div>
                  </div>

                  {installed ? (
                    <button
                      type="button"
                      onClick={() => void handleWalletConnect(wallet)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-900/15 bg-[#F35613] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D9460A]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Connect</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleWalletConnect(wallet)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-900/15 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:border-[#F35613]/50 hover:text-[#C93F08]"
                    >
                      <span>Install</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Social Accounts */}
        <section className="rounded-3xl border border-neutral-900/15 bg-white/92 p-6 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:p-7">
          <h2 className="font-display text-xl font-bold text-neutral-950">
            Social Account Sign In
          </h2>
          <p className="mt-1 text-sm text-neutral-700">
            Choose Discord, Gmail, or X to personalize your local Mintward audit
            workspace without external tracking.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            {SOCIAL_PROVIDERS.map((sp) => {
              const active = activeSocial === sp.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setActiveSocial(sp.id)}
                  className={[
                    "flex flex-col items-center gap-2 rounded-2xl border p-3.5 transition-all",
                    active
                      ? "border-[#F35613] bg-[#F35613]/10 text-[#C93F08]"
                      : "border-neutral-900/12 bg-[#F8F8F6] text-neutral-800 hover:border-[#F35613]/40 hover:bg-white",
                  ].join(" ")}
                >
                  <img
                    src={sp.logo}
                    alt={sp.name}
                    className="h-6 w-6 object-contain"
                  />
                  <span className="text-xs font-bold">{sp.name}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSocialSignIn} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="socialIdentifier"
                className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
              >
                {currentSocial.name} Handle or Email
              </label>
              <input
                id="socialIdentifier"
                type="text"
                value={socialInput}
                onChange={(e) => setSocialInput(e.target.value)}
                placeholder={currentSocial.placeholder}
                className="mt-2 w-full rounded-2xl border border-neutral-900/20 bg-white px-4 py-3 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-[#F35613] focus:outline-none focus:ring-2 focus:ring-[#F35613]/20"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl border border-neutral-900/15 bg-[#F35613] px-5 py-3.5 font-display text-sm font-bold text-white shadow-sm transition-all hover:bg-[#D9460A]"
            >
              Continue with {currentSocial.name}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
