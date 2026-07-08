"use client";

import { useWallet } from "@/context/WalletContext";
import { X, Wallet, ExternalLink, Loader2, Shield } from "lucide-react";

// Friendly label shown below wallet name instead of raw rdns
const RDNS_LABEL: Record<string, string> = {
  "io.metamask":         "MetaMask",
  "io.rabby":            "Rabby",
  "com.coinbase.wallet": "Coinbase Wallet",
  "com.brave.wallet":    "Brave",
  "com.trustwallet.app": "Trust Wallet",
  "io.zerion.wallet":    "Zerion",
  "com.okex.wallet":     "OKX Wallet",
};

// Emoji fallback when wallet provides no icon via EIP-6963
const RDNS_EMOJI: Record<string, string> = {
  "io.metamask":         "🦊",
  "io.rabby":            "🐰",
  "com.coinbase.wallet": "🔵",
  "com.brave.wallet":    "🦁",
  "com.trustwallet.app": "🛡️",
  "io.zerion.wallet":    "⚡",
  "com.okex.wallet":     "🔷",
};

const INSTALL_OPTIONS = [
  { name: "MetaMask",     desc: "Most popular EVM wallet",  href: "https://metamask.io/download/" },
  { name: "Rabby Wallet", desc: "Multi-chain smart wallet", href: "https://rabby.io/" },
  { name: "Trust Wallet", desc: "Mobile & browser wallet",  href: "https://trustwallet.com/browser-extension" },
];

export function WalletModal() {
  const { availableWallets, showModal, closeModal, connect, connecting } = useWallet();

  if (!showModal) return null;

  const hasWallets = availableWallets.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
      onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
    >
      <div className="w-full max-w-md bg-[#1a1f2e] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-signal-orange/15 flex items-center justify-center">
              <Wallet size={14} className="text-signal-orange" />
            </div>
            <p className="font-display font-semibold text-survey-white text-[15px]">Connect Wallet</p>
          </div>
          <button
            onClick={closeModal}
            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-concrete hover:text-survey-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {hasWallets ? (
          /* ── Wallet picker ── */
          <div className="p-4 space-y-1.5">
            <p className="text-[11px] font-mono text-concrete/60 uppercase tracking-widest px-2 pb-1">
              Detected wallets
            </p>
            {availableWallets.map((w) => {
              const label = RDNS_LABEL[w.rdns] ?? w.name;
              return (
                <button
                  key={w.rdns}
                  onClick={() => connect(w)}
                  disabled={connecting}
                  className="w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left bg-white/3 border border-white/6 hover:bg-signal-orange/8 hover:border-signal-orange/25 disabled:opacity-40 transition-all group"
                >
                  {/* Icon */}
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-white/8 flex items-center justify-center overflow-hidden">
                    {w.icon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={w.icon} alt={w.name} className="w-7 h-7 rounded-lg object-contain" />
                    ) : (
                      <span className="text-2xl leading-none">{RDNS_EMOJI[w.rdns] ?? "🔑"}</span>
                    )}
                  </div>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <p className="text-survey-white text-[14px] font-semibold group-hover:text-signal-orange transition-colors">
                      {label}
                    </p>
                    <p className="text-concrete/50 text-[11px] mt-0.5">EVM · EIP-1193</p>
                  </div>

                  {connecting ? (
                    <Loader2 size={15} className="text-concrete animate-spin flex-shrink-0" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border border-white/15 flex items-center justify-center flex-shrink-0 group-hover:border-signal-orange/40 transition-colors">
                      <div className="w-2 h-2 rounded-full bg-white/20 group-hover:bg-signal-orange transition-colors" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          /* ── No wallet detected ── */
          <div className="px-6 py-7 space-y-5">
            <div className="text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl border border-white/10 bg-white/5 flex items-center justify-center">
                <Wallet size={22} className="text-concrete/60" />
              </div>
              <div>
                <p className="text-survey-white font-semibold text-[15px]">No wallet detected</p>
                <p className="text-concrete/70 text-xs mt-1.5 leading-relaxed">
                  Install a browser wallet extension and reload this page to connect.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-mono text-concrete/50 uppercase tracking-widest">Popular wallets</p>
              {INSTALL_OPTIONS.map(({ name, desc, href }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between w-full px-4 py-3 rounded-xl border border-white/8 bg-white/3 hover:bg-white/6 hover:border-white/15 transition-all group"
                >
                  <div>
                    <p className="text-survey-white text-[13px] font-medium group-hover:text-signal-orange transition-colors">{name}</p>
                    <p className="text-concrete/50 text-[11px] mt-0.5">{desc}</p>
                  </div>
                  <ExternalLink size={13} className="text-concrete/40 group-hover:text-signal-orange transition-colors flex-shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/6 flex items-center justify-center gap-1.5">
          <Shield size={10} className="text-concrete/30" />
          <p className="text-[10px] font-mono text-concrete/40">
            GenLayer StudioNet · Chain ID 61999
          </p>
        </div>
      </div>
    </div>
  );
}
