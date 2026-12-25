# Mintward

Mintward is a multi chain EVM token security, honeypot detection, holder concentration, and live DEX liquidity proof application powered by Primus Labs zkTLS.

## Live Links

* Live Application: https://mintward.vercel.app
* Source Repository: https://github.com/Safin00050/mintward

## What Mintward Solves

Traders, listing teams, and community moderators often rely on unverified screenshots to judge whether a token contract is safe or liquid. Screenshots can be edited in seconds and offer no proof that the underlying market data came from an authoritative registry at a specific timestamp.

Mintward inspects any EVM token contract across Ethereum, Base, Arbitrum, BNB Smart Chain, Polygon, and Optimism by attesting two independent live registries through Primus Labs zkTLS:

* **GoPlus Security Registry**: Honeypot simulation, buy and sell taxes, verified source code status, proxy upgradeability, mint authority, hidden owner flags, blacklist controls, transfer pause switches, and top 10 holder concentration.
* **DexScreener Market Feed**: Live DEX pool depth, cross pool liquidity, 24 hour trading volume, buy versus sell order flow, and trade tax plus slippage impact simulation.

Every completed inspection outputs a cryptographically signed proof receipt with a portable certificate URL and JSON envelope that anyone can independently verify against tampering.

## Key Capabilities

* **Six EVM Networks**: Ethereum, Base, Arbitrum, BNB Smart Chain, Polygon, and Optimism with instant one click presets for USDC, UNI, PEPE, AERO, ARB, and CAKE.
* **Four Audit Modes**: Full Dual Source Audit, Contract Security Audit, Live DEX Liquidity Proof, and Holder Concentration Audit.
* **Interactive Analytics**: Safety score ring from 0 to 100, five axis risk radar chart, buy versus sell order flow bar, interactive trade tax and slippage simulator, and top holder breakdown.
* **Independent Tamper Verifier**: Paste any proof JSON or load a certificate URL on the Verify Proof page to check the SHA256 payload digest, server HMAC signature, and Primus zkTLS attestor signatures.
* **Wallet and Social Sign In**: Connect with MetaMask, Rabby, WalletConnect, X, Google, or GitHub to keep a personal history of recent audits.

## Primus zkTLS Integration

Mintward uses the official Primus Labs Core zkTLS SDK in proxy TLS mode with AES128 GCM cipher suites. When Primus credentials are configured on the server, each upstream registry call is attested by a Primus attestor node and verified cryptographically before the receipt is issued. When credentials are omitted locally, Mintward runs cleanly in Preview Mode so contributors can inspect the full interface without secrets.

## Local Development

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser. Copy the example environment file to your local environment file and supply your Mintward Primus App ID, App Secret, and signing secret to enable live Primus zkTLS attestations.

## Architecture

* **Next.js App Router and TypeScript**: Server API routes handle Primus zkTLS attestation, scoring, receipt signing, and independent verification.
* **Stateless Portable Receipts**: Signed proof envelopes encode cleanly into shareable certificate URLs so receipts remain verifiable without a central database.
* **Zero Secret Exposure**: Primus credentials and signing keys remain strictly on the server and are never bundled into client JavaScript.
