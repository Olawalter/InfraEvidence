"use client";

import type { Urgency } from "@/lib/types";
import { AlertTriangle, AlertOctagon, Info, Zap } from "lucide-react";

interface Props {
  urgency: Urgency | string;
  label?: string;
}

const CONFIG: Record<string, {
  bg: string; border: string; text: string; icon: React.ReactNode; pulse: boolean; label: string;
}> = {
  low: {
    bg: "bg-repair-green/10", border: "border-repair-green/30",
    text: "text-repair-green", icon: <Info size={16} />,
    pulse: false, label: "LOW URGENCY",
  },
  moderate: {
    bg: "bg-warning-amber/10", border: "border-warning-amber/30",
    text: "text-warning-amber", icon: <Zap size={16} />,
    pulse: false, label: "MODERATE URGENCY",
  },
  urgent: {
    bg: "bg-signal-orange/15", border: "border-signal-orange/50",
    text: "text-signal-orange", icon: <AlertTriangle size={16} />,
    pulse: true, label: "URGENT",
  },
  emergency: {
    bg: "bg-hazard-red/20", border: "border-hazard-red/70",
    text: "text-hazard-red", icon: <AlertOctagon size={16} />,
    pulse: true, label: "EMERGENCY ESCALATION",
  },
  unknown: {
    bg: "bg-concrete/10", border: "border-concrete/20",
    text: "text-concrete", icon: <Info size={16} />,
    pulse: false, label: "URGENCY UNKNOWN",
  },
};

export function UrgencySirenRail({ urgency, label }: Props) {
  const cfg = CONFIG[urgency] ?? CONFIG.unknown;

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded border ${cfg.bg} ${cfg.border}`}>
      <span className={`${cfg.text} ${cfg.pulse ? "siren-pulse" : ""}`}>
        {cfg.icon}
      </span>
      <div>
        <p className={`font-mono font-semibold text-xs tracking-widest ${cfg.text}`}>
          {label ?? cfg.label}
        </p>
        {urgency === "emergency" && (
          <p className="text-[10px] text-hazard-red/80 mt-0.5">
            Escalate immediately to qualified human authorities
          </p>
        )}
      </div>
      {cfg.pulse && (
        <div className={`ml-auto flex gap-1`}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`w-1.5 h-6 rounded-sm ${cfg.text.replace("text-", "bg-")} opacity-80 siren-pulse`}
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
