"use client";

import { ExternalLink, Hash } from "lucide-react";

interface Props {
  txHash?: string;
  label?: string;
}

export function ExplorerLinkCard({ txHash, label = "View on Explorer" }: Props) {
  const EXPLORER = process.env.NEXT_PUBLIC_GENLAYER_EXPLORER_URL ?? "https://explorer-studio.genlayer.com";
  const url = txHash ? `${EXPLORER}/tx/${txHash}` : EXPLORER;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 px-3 py-2 rounded border border-grid-cyan/30 bg-grid-cyan/5 text-grid-cyan hover:bg-grid-cyan/10 transition-colors text-xs font-mono"
    >
      <ExternalLink size={12} />
      <span>{label}</span>
      {txHash && (
        <>
          <Hash size={10} className="ml-2 text-concrete/50" />
          <span className="text-concrete/50 truncate max-w-[120px]">{txHash.slice(0, 12)}…</span>
        </>
      )}
    </a>
  );
}
