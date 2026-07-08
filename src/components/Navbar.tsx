"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@/context/WalletContext";
import { WalletModal } from "@/components/WalletModal";
import { shortAddress } from "@/lib/utils";
import { Shield, LayoutDashboard, Search, PlusCircle, Activity, Settings, AlertTriangle } from "lucide-react";

const NAV_LINKS = [
  { href: "/explore",    label: "Explore",      icon: Search },
  { href: "/create",     label: "Submit Case",  icon: PlusCircle },
  { href: "/dashboard",  label: "Dashboard",    icon: LayoutDashboard },
  { href: "/activity",   label: "Activity",     icon: Activity },
  { href: "/admin",      label: "Admin",        icon: Settings },
];

export function Navbar() {
  const { address, connecting, connected, wrongNetwork, openModal, disconnect, switchNetwork } = useWallet();
  const pathname = usePathname();

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-40 border-b border-signal-orange/20 bg-asphalt/95 backdrop-blur-sm">
        {/* Wrong-network banner */}
        {wrongNetwork && (
          <div className="flex items-center justify-center gap-2 px-4 py-1.5 bg-hazard-red/10 border-b border-hazard-red/30">
            <AlertTriangle size={11} className="text-hazard-red" />
            <span className="text-[10px] font-mono text-hazard-red">
              Wrong network — Span requires GenLayer StudioNet (Chain 61999)
            </span>
            <button
              onClick={switchNetwork}
              className="text-[10px] font-mono text-hazard-red underline underline-offset-2 hover:text-survey-white ml-1"
            >
              Switch
            </button>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded border border-signal-orange/60 bg-signal-orange/10 flex items-center justify-center">
              <Shield size={16} className="text-signal-orange" />
            </div>
            <span className="font-display font-bold text-xl text-survey-white tracking-tight">SPAN</span>
            <span className="hidden sm:block text-xs text-concrete font-mono mt-1">INFRA EVIDENCE</span>
          </Link>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(href + "/");
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                    active
                      ? "text-signal-orange bg-signal-orange/10"
                      : "text-concrete hover:text-survey-white hover:bg-steel"
                  }`}
                >
                  <Icon size={13} />
                  {label}
                </Link>
              );
            })}
          </div>

          {/* Wallet */}
          <div>
            {connected && address ? (
              <div className="flex items-center gap-2">
                <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded border ${
                  wrongNetwork
                    ? "border-hazard-red/40 bg-hazard-red/5"
                    : "border-repair-green/30 bg-repair-green/5"
                }`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${wrongNetwork ? "bg-hazard-red" : "bg-repair-green siren-pulse-slow"}`} />
                  <span className={`text-xs font-mono ${wrongNetwork ? "text-hazard-red" : "text-repair-green"}`}>
                    {shortAddress(address)}
                  </span>
                </div>
                <button
                  onClick={disconnect}
                  className="px-3 py-1.5 text-xs font-medium text-concrete hover:text-hazard-red border border-concrete/20 hover:border-hazard-red/40 rounded transition-colors"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={openModal}
                disabled={connecting}
                className="px-4 py-1.5 text-xs font-medium text-asphalt bg-signal-orange hover:bg-signal-orange/90 disabled:opacity-50 rounded transition-colors"
              >
                {connecting ? "Connecting…" : "Connect Wallet"}
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Wallet selection modal — rendered here so it's inside WalletProvider */}
      <WalletModal />
    </>
  );
}
