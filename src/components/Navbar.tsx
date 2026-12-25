"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, LogOut, ShieldCheck, UserCircle2 } from "lucide-react";
import {
  clearUserSession,
  loadUserSession,
  type UserSession,
} from "@/lib/client-storage";

interface StatusData {
  primusConfigured: boolean;
  mode: "live" | "preview";
}

export default function Navbar() {
  const pathname = usePathname();
  const [status, setStatus] = useState<StatusData>({
    primusConfigured: false,
    mode: "preview",
  });
  const [session, setSession] = useState<UserSession | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: StatusData) => {
        if (active && data && typeof data.primusConfigured === "boolean") {
          setStatus(data);
        }
      })
      .catch(() => {
        // default stays preview
      });

    const syncSession = () => setSession(loadUserSession());
    syncSession();
    window.addEventListener("mintward-session-change", syncSession);
    window.addEventListener("storage", syncSession);
    return () => {
      active = false;
      window.removeEventListener("mintward-session-change", syncSession);
      window.removeEventListener("storage", syncSession);
    };
  }, []);

  const navItems = [
    { href: "/", label: "Token Inspector" },
    { href: "/verify", label: "Verify Proof" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-900/15 bg-white/88 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2 sm:gap-2.5">
            <img
              src="/mintward-logo.svg"
              alt="Mintward Logo"
              className="h-8 w-8 rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-9"
            />
            <div className="flex flex-col">
              <span className="font-display text-base font-bold tracking-tight text-neutral-950 sm:text-xl">
                Mintward
              </span>
              <span className="hidden text-[11px] font-semibold text-[#F35613] sm:block">
                Token Security and Liquidity Proof
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={[
                    "rounded-xl px-3.5 py-2 text-sm font-semibold transition-all",
                    active
                      ? "border border-[#F35613]/30 bg-[#F35613]/10 text-[#C93F08]"
                      : "text-neutral-700 hover:bg-neutral-900/5 hover:text-neutral-950",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {status.primusConfigured ? (
            <div className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#2563EB]/25 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-xs sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-neutral-900/10 bg-[#EFEFEF] p-0.5">
                <img
                  src="/brand/primus-mark.svg"
                  alt="Primus Labs"
                  className="h-3.5 w-3.5"
                />
              </span>
              <span>Live on Primus</span>
              <CheckCircle2 className="h-3.5 w-3.5 animate-pulse text-[#2563EB]" />
            </div>
          ) : (
            <div className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-900/15 bg-white/95 px-2 py-1 text-[11px] font-semibold text-neutral-800 shadow-xs sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs">
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-neutral-900/10 bg-[#EFEFEF] p-0.5">
                <img
                  src="/brand/primus-mark.svg"
                  alt="Primus Labs"
                  className="h-3.5 w-3.5"
                />
              </span>
              <span className="hidden sm:inline">Primus zkTLS Ready (Preview)</span>
              <span className="sm:hidden">Preview Mode</span>
            </div>
          )}

          {session ? (
            <div className="flex items-center gap-1.5 rounded-full border border-neutral-900/15 bg-white/95 py-1 pl-2.5 pr-1.5 shadow-xs">
              <ShieldCheck className="h-4 w-4 text-[#0F8A5F]" />
              <span className="max-w-[120px] truncate text-xs font-semibold text-neutral-900">
                {session.displayLabel}
              </span>
              <button
                type="button"
                onClick={() => clearUserSession()}
                title="Sign Out"
                className="rounded-full p-1 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={[
                "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-neutral-900/15 px-2.5 py-1.5 text-[11px] font-bold transition-all sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm",
                pathname === "/login"
                  ? "bg-[#D9460A] text-white shadow-sm"
                  : "bg-[#F35613] text-white shadow-sm hover:bg-[#D9460A]",
              ].join(" ")}
            >
              <UserCircle2 className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 border-t border-neutral-900/10 px-4 py-2 md:hidden">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "rounded-lg px-3 py-1.5 text-xs font-semibold",
                active
                  ? "border border-[#F35613]/30 bg-[#F35613]/10 text-[#C93F08]"
                  : "text-neutral-700 hover:bg-neutral-900/5",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
