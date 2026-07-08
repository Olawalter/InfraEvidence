"use client";

import type { PublicUpdateAlignment } from "@/lib/types";
import { CheckCircle, AlertTriangle, XCircle, HelpCircle, MinusCircle, ExternalLink } from "lucide-react";

interface Props {
  alignment: PublicUpdateAlignment | string;
  agencyUrls: string[];
}

const CONFIG: Record<string, { label: string; color: string; border: string; bg: string; icon: React.ReactNode }> = {
  aligned: {
    label: "AGENCY UPDATES ALIGN WITH EVIDENCE",
    color: "text-repair-green", border: "border-repair-green/30", bg: "bg-repair-green/5",
    icon: <CheckCircle size={14} />,
  },
  partially_aligned: {
    label: "PARTIAL ALIGNMENT WITH AGENCY UPDATES",
    color: "text-warning-amber", border: "border-warning-amber/30", bg: "bg-warning-amber/5",
    icon: <AlertTriangle size={14} />,
  },
  contradicted: {
    label: "AGENCY UPDATES CONTRADICT EVIDENCE",
    color: "text-hazard-red", border: "border-hazard-red/40", bg: "bg-hazard-red/5",
    icon: <XCircle size={14} />,
  },
  unclear: {
    label: "ALIGNMENT UNCLEAR",
    color: "text-concrete", border: "border-concrete/20", bg: "bg-concrete/5",
    icon: <HelpCircle size={14} />,
  },
  not_applicable: {
    label: "NO AGENCY UPDATE COMPARISON",
    color: "text-concrete/50", border: "border-concrete/10", bg: "bg-concrete/5",
    icon: <MinusCircle size={14} />,
  },
};

export function AgencyUpdateLens({ alignment, agencyUrls }: Props) {
  const cfg = CONFIG[alignment] ?? CONFIG.unclear;
  const hasUrls = agencyUrls.filter(Boolean).length > 0;

  return (
    <div className={`rounded border ${cfg.border} ${cfg.bg} p-4 space-y-3`}>
      <div className="flex items-center gap-2">
        <span className={cfg.color}>{cfg.icon}</span>
        <p className={`text-xs font-mono font-semibold tracking-wider ${cfg.color}`}>
          {cfg.label}
        </p>
      </div>
      {hasUrls && (
        <div className="space-y-1">
          <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Agency Links</p>
          {agencyUrls.filter(Boolean).map((url, i) => (
            <a
              key={i}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-1 text-xs ${cfg.color} hover:underline truncate`}
            >
              <ExternalLink size={10} />
              {url}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
