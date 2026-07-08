"use client";

import type { AdminMonitorStats } from "@/lib/types";
import { labelify, riskColor, urgencyColor } from "@/lib/utils";
import { Database, Eye, AlertTriangle, Clock, BarChart3 } from "lucide-react";

interface Props {
  stats: AdminMonitorStats;
}

function StatCell({ label, value, color = "text-survey-white" }: {
  label: string; value: string | number; color?: string;
}) {
  return (
    <div className="panel p-4 space-y-1">
      <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">{label}</p>
      <p className={`font-display font-bold text-2xl ${color}`}>{value}</p>
    </div>
  );
}

function DistRow({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-mono text-concrete w-28 truncate">{labelify(label)}</span>
      <div className="flex-1 h-1.5 bg-steel rounded-full overflow-hidden">
        <div className="h-full bg-signal-orange/60 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-concrete w-8 text-right">{count}</span>
    </div>
  );
}

export function AdminObservatoryGrid({ stats }: Props) {
  const total = stats.total_cases || 1;

  return (
    <div className="space-y-6">
      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCell label="Total Cases" value={stats.total_cases} color="text-survey-white" />
        <StatCell label="Pending Verdicts" value={stats.pending_verdicts} color="text-warning-amber" />
        <StatCell label="Stuck Reviews" value={stats.stuck_reviews} color="text-hazard-red" />
        <StatCell label="Verdicts Issued" value={stats.verdict_count} color="text-grid-cyan" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCell label="Public Cases" value={stats.public_cases} color="text-repair-green" />
        <StatCell label="Private Cases" value={stats.private_cases} color="text-concrete" />
      </div>

      {/* Status distribution */}
      {Object.keys(stats.status_distribution).length > 0 && (
        <div className="panel p-4 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 size={13} className="text-signal-orange" />
            <p className="text-xs font-mono text-concrete uppercase tracking-wider">Status Distribution</p>
          </div>
          {Object.entries(stats.status_distribution)
            .sort(([, a], [, b]) => (b as number) - (a as number))
            .map(([s, n]) => (
              <DistRow key={s} label={s} count={n as number} total={total} />
            ))}
        </div>
      )}

      {/* Risk distribution */}
      {Object.keys(stats.risk_distribution).length > 0 && (
        <div className="panel p-4 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={13} className="text-signal-orange" />
            <p className="text-xs font-mono text-concrete uppercase tracking-wider">Risk Distribution</p>
          </div>
          {Object.entries(stats.risk_distribution).map(([t, n]) => (
            <DistRow key={t} label={t} count={n as number} total={stats.verdict_count || 1} />
          ))}
        </div>
      )}

      {/* Urgency distribution */}
      {Object.keys(stats.urgency_distribution).length > 0 && (
        <div className="panel p-4 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Clock size={13} className="text-signal-orange" />
            <p className="text-xs font-mono text-concrete uppercase tracking-wider">Urgency Distribution</p>
          </div>
          {Object.entries(stats.urgency_distribution).map(([u, n]) => (
            <DistRow key={u} label={u} count={n as number} total={stats.verdict_count || 1} />
          ))}
        </div>
      )}

      {/* Admin notice */}
      <div className="flex items-center gap-2 px-4 py-3 rounded border border-concrete/10 bg-concrete/5">
        <Eye size={13} className="text-concrete" />
        <p className="text-xs text-concrete font-mono">
          ADMIN MONITOR — OBSERVABILITY ONLY. NO MUTATION CONTROLS. NO VERDICT OVERRIDES.
        </p>
      </div>
    </div>
  );
}
