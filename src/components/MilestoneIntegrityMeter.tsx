"use client";

import type { MilestoneConfidence } from "@/lib/types";
import { CheckCircle, AlertTriangle, XCircle, HelpCircle, MinusCircle } from "lucide-react";

interface Props {
  confidence: MilestoneConfidence | string;
}

const CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode; pct: number }> = {
  complete: {
    label: "MILESTONE COMPLETE",
    color: "text-repair-green",
    bg: "bg-repair-green",
    icon: <CheckCircle size={14} />,
    pct: 100,
  },
  partial: {
    label: "PARTIAL COMPLETION",
    color: "text-warning-amber",
    bg: "bg-warning-amber",
    icon: <AlertTriangle size={14} />,
    pct: 55,
  },
  disputed: {
    label: "MILESTONE DISPUTED",
    color: "text-hazard-red",
    bg: "bg-hazard-red",
    icon: <XCircle size={14} />,
    pct: 20,
  },
  unverifiable: {
    label: "UNVERIFIABLE",
    color: "text-concrete",
    bg: "bg-concrete",
    icon: <HelpCircle size={14} />,
    pct: 10,
  },
  not_applicable: {
    label: "NOT APPLICABLE",
    color: "text-concrete/50",
    bg: "bg-concrete/30",
    icon: <MinusCircle size={14} />,
    pct: 0,
  },
};

export function MilestoneIntegrityMeter({ confidence }: Props) {
  const cfg = CONFIG[confidence] ?? CONFIG.not_applicable;

  if (confidence === "not_applicable") {
    return (
      <div className="flex items-center gap-2 text-concrete/50">
        <MinusCircle size={13} />
        <span className="text-xs font-mono">Milestone N/A</span>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span className={cfg.color}>{cfg.icon}</span>
        <span className={`text-xs font-mono font-semibold tracking-wider ${cfg.color}`}>
          {cfg.label}
        </span>
        <span className={`ml-auto text-xs font-mono ${cfg.color}`}>{cfg.pct}%</span>
      </div>
      <div className="h-1.5 bg-steel rounded-full overflow-hidden">
        <div
          className={`h-full ${cfg.bg} rounded-full transition-all duration-700`}
          style={{ width: `${cfg.pct}%` }}
        />
      </div>
    </div>
  );
}
