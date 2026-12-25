import Link from "next/link";

const SOCIAL_LINKS = [
  {
    name: "Medium",
    href: "https://medium.com/@primuslabs",
    icon: "/social/medium.svg",
  },
  {
    name: "Discord",
    href: "https://discord.com/invite/pdrNxRrApX",
    icon: "/social/discord.svg",
  },
  {
    name: "X",
    href: "https://x.com/primus_labs",
    icon: "/social/x.svg",
  },
];

export default function Footer() {
  return (
    <footer className="relative z-10 mt-20 border-t border-neutral-900/15 bg-white/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/mintward-logo.svg"
                alt="Mintward"
                className="h-8 w-8 rounded-lg shadow-xs"
              />
              <span className="font-display text-lg font-bold text-neutral-950">
                Mintward
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-neutral-700">
              Multi chain token contract security, honeypot detection, holder
              concentration analysis, and live DEX liquidity proof built for
              Primus Labs zkTLS.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-neutral-950">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-neutral-700">
              <li>
                <Link href="/" className="transition-colors hover:text-[#F35613]">
                  Live Token Inspector
                </Link>
              </li>
              <li>
                <Link href="/verify" className="transition-colors hover:text-[#F35613]">
                  Proof Tamper Verifier
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition-colors hover:text-[#F35613]">
                  Wallet and Account Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-sm text-neutral-700">
              Follow Primus Labs engineering updates and community channels.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.name}
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-900/15 bg-white px-3 py-2 text-xs font-semibold text-neutral-800 shadow-xs transition-all hover:border-[#F35613]/50 hover:bg-[#F35613]/5 hover:text-[#C93F08]"
                >
                  <img
                    src={item.icon}
                    alt={item.name}
                    className="h-4 w-4 object-contain"
                  />
                  <span>{item.name}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-neutral-900/10 pt-8 sm:flex-row">
          <p className="text-xs font-medium text-neutral-600">
            Mintward Dual Source Token Safety and Liquidity Audit Platform
          </p>
          <a
            href="https://primuslabs.xyz"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 rounded-xl border border-neutral-900/15 bg-white px-3.5 py-2 shadow-xs transition-colors hover:border-[#F35613]/50 hover:bg-[#EFEFEF]/60"
          >
            <span className="text-xs font-semibold text-neutral-700">
              Powered by
            </span>
            <img
              src="/brand/primus-logo.svg"
              alt="Primus Labs"
              className="h-4 w-auto object-contain"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
