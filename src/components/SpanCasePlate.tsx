"use client";

import Link from "next/link";
import { InfrastructureCase } from "@/lib/types";
import { labelify, statusColor, riskColor, urgencyColor, infrastructureIcon, formatTs } from "@/lib/utils";
import { AlertTriangle, MapPin, Clock } from "lucide-react";

interface Props {
  c: InfrastructureCase | Record<string, unknown>;
  href?: string;
  verdict?: { risk_tier?: string; urgency?: string; case_classification?: string } | null;
}

export function SpanCasePlate({ c: rawCase, href, verdict }: Props) {
  const c = rawCase as InfrastructureCase;
  const isEmergency = c.status === "emergency_escalation" || verdict?.urgency === "emergency";

  const plate = (
    <div className={`case-plate p-4 ${isEmergency ? "border-hazard-red/60 glow-red" : ""}`}>
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{infrastructureIcon(c.infrastructure_type)}</span>
          <div>
            <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">
              CASE #{c.case_id} · {c.infrastructure_type?.replace(/_/g, " ")}
            </p>
            <h3 className="font-display font-semibold text-survey-white text-sm mt-0.5 leading-tight">
              {c.title}
            </h3>
          </div>
        </div>
        <span className={`status-pill text-[10px] ${statusColor(c.status)}`}>
          {labelify(c.status)}
        </span>
      </div>

      {/* Issue + focus */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <span className="infra-badge">{c.issue_category?.replace(/_/g, " ")}</span>
        <span className="text-xs px-2 py-0.5 rounded bg-steel border border-grid-cyan/20 text-grid-cyan font-mono">
          {c.review_focus?.replace(/_/g, " ")}
        </span>
      </div>

      {/* Location + date row */}
      <div className="flex items-center gap-4 text-xs text-concrete">
        <span className="flex items-center gap-1">
          <MapPin size={11} />
          <span className="truncate max-w-[160px]">{c.location_summary}</span>
        </span>
        <span className="flex items-center gap-1">
          <Clock size={11} />
          {formatTs(c.submitted_at)}
        </span>
      </div>

      {/* Verdict strip */}
      {verdict && (
        <div className="mt-3 pt-3 border-t border-signal-orange/10 flex items-center gap-3 flex-wrap">
          <span className={`text-xs font-mono font-semibold ${riskColor(verdict.risk_tier ?? "")}`}>
            RISK: {verdict.risk_tier?.toUpperCase()}
          </span>
          <span className={`text-xs font-mono font-semibold ${urgencyColor(verdict.urgency ?? "")}`}>
            URGENCY: {verdict.urgency?.toUpperCase()}
          </span>
          {verdict.urgency === "emergency" && (
            <AlertTriangle size={13} className="text-hazard-red siren-pulse" />
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return <Link href={href}>{plate}</Link>;
  }
  return plate;
}
