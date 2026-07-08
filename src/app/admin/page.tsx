"use client";

import { useEffect, useState } from "react";
import { getClient } from "@/lib/genlayer";
import { getAdminMonitorStats, explorerContractUrl } from "@/lib/genlayer";
import type { AdminMonitorStats } from "@/lib/types";
import { AdminObservatoryGrid } from "@/components/AdminObservatoryGrid";
import { Settings, RefreshCw, ExternalLink } from "lucide-react";

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS ?? "Not deployed";
const EXPLORER_URL = process.env.NEXT_PUBLIC_GENLAYER_EXPLORER_URL ?? "https://explorer-studio.genlayer.com";

export default function AdminPage() {
  const [stats, setStats] = useState<AdminMonitorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  async function load() {
    setLoading(true);
    try {
      const client = getClient();
      const raw = await getAdminMonitorStats(client);
      setStats(raw as unknown as AdminMonitorStats);
      setLastRefresh(new Date());
    } catch (err) {
      console.error("Admin stats error:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Settings size={20} className="text-signal-orange" />
          <div>
            <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Read-Only</p>
            <h1 className="font-display font-bold text-3xl text-survey-white">Admin Observatory</h1>
          </div>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 border border-signal-orange/30 text-signal-orange text-xs rounded hover:bg-signal-orange/10 disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Contract info */}
      <div className="panel p-5 mb-6 space-y-3">
        <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Contract Info</p>
        <div className="grid md:grid-cols-3 gap-4 text-xs font-mono">
          <div>
            <p className="text-concrete/60 mb-1">NETWORK</p>
            <p className="text-survey-white">GenLayer StudioNet</p>
          </div>
          <div>
            <p className="text-concrete/60 mb-1">CHAIN ID</p>
            <p className="text-survey-white">61999</p>
          </div>
          <div>
            <p className="text-concrete/60 mb-1">VERSION</p>
            <p className="text-survey-white">1.0.0 — SpanProtocol</p>
          </div>
        </div>
        <div>
          <p className="text-concrete/60 text-xs font-mono mb-1">CONTRACT ADDRESS</p>
          <div className="flex items-center gap-2">
            <p className="text-grid-cyan text-xs font-mono truncate">{CONTRACT_ADDRESS}</p>
            {CONTRACT_ADDRESS !== "Not deployed" && (
              <a
                href={explorerContractUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-grid-cyan hover:text-survey-white"
              >
                <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>
        <div>
          <p className="text-concrete/60 text-xs font-mono mb-1">RPC</p>
          <p className="text-concrete text-xs font-mono">https://studio.genlayer.com/api</p>
        </div>
        <div>
          <p className="text-concrete/60 text-xs font-mono mb-1">EXPLORER</p>
          <a href={EXPLORER_URL} target="_blank" rel="noopener noreferrer" className="text-grid-cyan text-xs font-mono hover:underline">
            {EXPLORER_URL}
          </a>
        </div>
      </div>

      {/* Last refresh */}
      {lastRefresh && (
        <p className="text-[10px] font-mono text-concrete/40 mb-4">
          Last refreshed: {lastRefresh.toLocaleTimeString()}
        </p>
      )}

      {/* Stats */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-steel/50 rounded animate-pulse" />
          ))}
        </div>
      ) : stats ? (
        <AdminObservatoryGrid stats={stats} />
      ) : (
        <div className="text-center py-16 text-concrete">
          <p className="font-display font-semibold">Unable to load stats</p>
          <p className="text-sm mt-2">Ensure the contract is deployed and the address is set in .env.local</p>
        </div>
      )}
    </div>
  );
}
