import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CaseStatus, CaseClassification, RiskTier, Urgency, EvidenceQuality } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTs(ts: number): string {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatTsTime(ts: number): string {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function shortAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function labelify(snake: string): string {
  return snake.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── Status colors ────────────────────────────────────────────────────────────

export function statusColor(status: CaseStatus | string): string {
  switch (status) {
    case "submitted":       return "text-grid-cyan border-grid-cyan/40 bg-grid-cyan/10";
    case "under_review":   return "text-warning-amber border-warning-amber/40 bg-warning-amber/10";
    case "monitor":        return "text-utility-blue border-utility-blue/40 bg-utility-blue/10";
    case "schedule_repair": return "text-signal-orange border-signal-orange/40 bg-signal-orange/10";
    case "urgent_action":  return "text-hazard-red border-hazard-red/40 bg-hazard-red/10";
    case "emergency_escalation": return "text-hazard-red border-hazard-red bg-hazard-red/20";
    case "milestone_confirmed": return "text-repair-green border-repair-green/40 bg-repair-green/10";
    case "milestone_partial": return "text-warning-amber border-warning-amber/40 bg-warning-amber/10";
    case "milestone_disputed": return "text-hazard-red border-hazard-red/40 bg-hazard-red/10";
    case "insufficient_evidence": return "text-concrete border-concrete/40 bg-concrete/10";
    case "specialist_review_required": return "text-signal-orange border-signal-orange/40 bg-signal-orange/10";
    case "withdrawn":      return "text-concrete/60 border-concrete/20 bg-concrete/5";
    case "archived":       return "text-concrete/40 border-concrete/20 bg-concrete/5";
    default:               return "text-concrete border-concrete/30 bg-concrete/10";
  }
}

export function riskColor(tier: RiskTier | string): string {
  switch (tier) {
    case "low":      return "text-repair-green";
    case "medium":   return "text-warning-amber";
    case "high":     return "text-signal-orange";
    case "critical": return "text-hazard-red";
    default:         return "text-concrete";
  }
}

export function urgencyColor(urgency: Urgency | string): string {
  switch (urgency) {
    case "low":       return "text-repair-green";
    case "moderate":  return "text-warning-amber";
    case "urgent":    return "text-signal-orange";
    case "emergency": return "text-hazard-red";
    default:          return "text-concrete";
  }
}

export function evidenceColor(quality: EvidenceQuality | string): string {
  switch (quality) {
    case "strong":  return "text-repair-green";
    case "medium":  return "text-warning-amber";
    case "weak":    return "text-signal-orange";
    case "missing": return "text-hazard-red";
    default:        return "text-concrete";
  }
}

export function classificationColor(c: CaseClassification | string): string {
  switch (c) {
    case "monitor":                    return "text-utility-blue";
    case "routine_maintenance":        return "text-grid-cyan";
    case "schedule_repair":            return "text-signal-orange";
    case "urgent_action":              return "text-hazard-red";
    case "emergency_escalation":       return "text-hazard-red";
    case "milestone_confirmed":        return "text-repair-green";
    case "milestone_partial":          return "text-warning-amber";
    case "milestone_disputed":         return "text-hazard-red";
    case "no_issue_supported":         return "text-repair-green";
    case "insufficient_evidence":      return "text-concrete";
    case "specialist_review_required": return "text-signal-orange";
    default:                           return "text-concrete";
  }
}

export function infrastructureIcon(type: string): string {
  const icons: Record<string, string> = {
    road: "🛣",
    bridge: "🌉",
    drainage: "🌊",
    power: "⚡",
    water: "💧",
    telecom: "📡",
    rail: "🚆",
    public_building: "🏛",
    school_facility: "🏫",
    hospital_facility: "🏥",
    market_facility: "🏪",
    waste_system: "♻️",
    streetlight: "💡",
    port_or_maritime: "⚓",
    unknown_or_mixed: "🔍",
  };
  return icons[type] ?? "🏗";
}
