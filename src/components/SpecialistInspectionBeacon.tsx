"use client";

import type { SpecialistInspectionNeed } from "@/lib/types";
import { ShieldCheck, AlertTriangle, Siren, HelpCircle, CheckCircle } from "lucide-react";

interface Props {
  need: SpecialistInspectionNeed | string;
}

const CONFIG: Record<string, { label: string; color: string; border: string; bg: string; icon: React.ReactNode; pulse: boolean }> = {
  not_needed: {
    label: "SPECIALIST INSPECTION: NOT NEEDED",
    color: "text-repair-green", border: "border-repair-green/20", bg: "bg-repair-green/5",
    icon: <CheckCircle size={14} />, pulse: false,
  },
  recommended: {
    label: "SPECIALIST INSPECTION RECOMMENDED",
    color: "text-warning-amber", border: "border-warning-amber/30", bg: "bg-warning-amber/5",
    icon: <AlertTriangle size={14} />, pulse: false,
  },
  required: {
    label: "SPECIALIST INSPECTION REQUIRED",
    color: "text-signal-orange", border: "border-signal-orange/40", bg: "bg-signal-orange/5",
    icon: <ShieldCheck size={14} />, pulse: true,
  },
  emergency_required: {
    label: "EMERGENCY SPECIALIST INSPECTION",
    color: "text-hazard-red", border: "border-hazard-red/60", bg: "bg-hazard-red/10",
    icon: <Siren size={14} />, pulse: true,
  },
  unclear: {
    label: "INSPECTION NEED UNCLEAR",
    color: "text-concrete", border: "border-concrete/20", bg: "bg-concrete/5",
    icon: <HelpCircle size={14} />, pulse: false,
  },
};

export function SpecialistInspectionBeacon({ need }: Props) {
  const cfg = CONFIG[need] ?? CONFIG.unclear;

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded border ${cfg.border} ${cfg.bg}`}>
      <span className={`${cfg.color} ${cfg.pulse ? "siren-pulse" : ""}`}>{cfg.icon}</span>
      <span className={`text-xs font-mono font-semibold tracking-wider ${cfg.color}`}>
        {cfg.label}
      </span>
    </div>
  );
}
