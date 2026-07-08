"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWallet } from "@/context/WalletContext";
import { getCasesByOwner, getCaseVerdict } from "@/lib/genlayer";
import type { InfrastructureCase, InfrastructureVerdict } from "@/lib/types";
import { SpanCasePlate } from "@/components/SpanCasePlate";
import { statusColor, labelify } from "@/lib/utils";
import { LayoutDashboard, AlertTriangle, Clock, CheckCircle, Archive, PlusCircle, Shield } from "lucide-react";

type Tab = "all" | "pending" | "urgent" | "completed" | "archived";

export default function DashboardPage() {
  const { client, address } = useWallet();
  const [cases, setCases] = useState<InfrastructureCase[]>([]);
  const [verdicts, setVerdicts] = useState<Record<number, InfrastructureVerdict>>({});
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("all");

  useEffect(() => {
    if (!address || !client) return;
    async function load() {
      setLoading(true);
      try {
        const raw = await getCasesByOwner(client!, address!);
        const caseList = (raw as unknown as InfrastructureCase[]) ?? [];
        setCases(caseList);

        const vMap: Record<number, InfrastructureVerdict> = {};
        for (const c of caseList) {
          if (c.latest_verdict_id > 0) {
            try {
              const v = await getCaseVerdict(client!, c.latest_verdict_id);
              vMap[c.case_id] = v as unknown as InfrastructureVerdict;
            } catch {}
          }
        }
        setVerdicts(vMap);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [address, client]);

  if (!address) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <Shield size={40} className="mx-auto text-signal-orange" />
        <h2 className="font-display font-bold text-2xl text-survey-white">Connect your wallet</h2>
        <p className="text-concrete">Your private dashboard requires a connected wallet.</p>
      </div>
    );
  }

  const activeCases   = cases.filter((c) => !["archived", "withdrawn"].includes(c.status));
  const urgentCases   = cases.filter((c) => ["urgent_action", "emergency_escalation"].includes(c.status));
  const pendingCases  = cases.filter((c) => ["submitted", "under_review"].includes(c.status));
  const resolvedCases = cases.filter((c) => ["monitor", "milestone_confirmed", "schedule_repair"].includes(c.status));
  const archivedCases = cases.filter((c) => ["archived", "withdrawn"].includes(c.status));

  const TABS: { id: Tab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: "all", label: "All Cases", icon: <LayoutDashboard size={12} />, count: cases.length },
    { id: "pending", label: "Pending Review", icon: <Clock size={12} />, count: pendingCases.length },
    { id: "urgent", label: "Urgent / Emergency", icon: <AlertTriangle size={12} />, count: urgentCases.length },
    { id: "completed", label: "Resolved", icon: <CheckCircle size={12} />, count: resolvedCases.length },
    { id: "archived", label: "Archived", icon: <Archive size={12} />, count: archivedCases.length },
  ];

  const displayCases: Record<Tab, InfrastructureCase[]> = {
    all: cases,
    pending: pendingCases,
    urgent: urgentCases,
    completed: resolvedCases,
    archived: archivedCases,
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-1">Private</p>
          <h1 className="font-display font-bold text-3xl text-survey-white">Owner Dashboard</h1>
          <p className="text-concrete text-sm mt-1">Your infrastructure cases — only visible to you.</p>
        </div>
        <Link
          href="/create"
          className="flex items-center gap-2 px-4 py-2 bg-signal-orange text-asphalt font-display font-semibold text-sm rounded hover:bg-signal-orange/90 transition-colors"
        >
          <PlusCircle size={14} /> New Case
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <div className="panel p-4">
          <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Total Cases</p>
          <p className="font-display font-bold text-2xl text-survey-white mt-1">{cases.length}</p>
        </div>
        <div className="panel p-4">
          <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Active</p>
          <p className="font-display font-bold text-2xl text-grid-cyan mt-1">{activeCases.length}</p>
        </div>
        <div className="panel p-4">
          <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Urgent</p>
          <p className={`font-display font-bold text-2xl mt-1 ${urgentCases.length > 0 ? "text-hazard-red siren-pulse" : "text-concrete"}`}>
            {urgentCases.length}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[10px] font-mono text-concrete uppercase tracking-wider">Pending Verdict</p>
          <p className="font-display font-bold text-2xl text-warning-amber mt-1">{pendingCases.length}</p>
        </div>
      </div>

      {/* High-risk alerts */}
      {urgentCases.length > 0 && (
        <div className="mb-6 p-4 rounded border border-hazard-red/40 bg-hazard-red/5">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={14} className="text-hazard-red siren-pulse" />
            <p className="text-xs font-mono font-semibold text-hazard-red uppercase tracking-wider">
              HIGH-RISK ALERTS — {urgentCases.length} case(s) require attention
            </p>
          </div>
          <div className="space-y-2">
            {urgentCases.map((c) => (
              <Link
                key={c.case_id}
                href={`/cases/${c.case_id}`}
                className="flex items-center justify-between p-2 rounded bg-steel hover:bg-steel/80 transition-colors"
              >
                <span className="text-xs text-survey-white">{c.title}</span>
                <span className={`status-pill text-[10px] ${statusColor(c.status)}`}>
                  {labelify(c.status)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-1 mb-6 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
              tab === t.id
                ? "text-signal-orange bg-signal-orange/10 border border-signal-orange/30"
                : "text-concrete hover:text-survey-white border border-transparent"
            }`}
          >
            {t.icon}
            {t.label}
            <span className="ml-1 text-[10px] font-mono">{t.count}</span>
          </button>
        ))}
      </div>

      {/* Cases */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-36 bg-steel/50 rounded animate-pulse" />
          ))}
        </div>
      ) : displayCases[tab].length === 0 ? (
        <div className="text-center py-16 text-concrete">
          <p className="font-display font-semibold mb-2">No cases in this category</p>
          {tab === "all" && (
            <Link href="/create" className="text-sm text-signal-orange hover:underline">
              Submit your first case →
            </Link>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {displayCases[tab].map((c) => (
            <SpanCasePlate
              key={c.case_id}
              c={c}
              href={`/cases/${c.case_id}`}
              verdict={verdicts[c.case_id] ?? null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
