"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWallet } from "@/context/WalletContext";
import { getWalletActivity } from "@/lib/genlayer";
import type { WalletActivity } from "@/lib/types";
import { statusColor, labelify, formatTsTime, infrastructureIcon } from "@/lib/utils";
import { Activity, Shield, ChevronRight } from "lucide-react";
import { explorerContractUrl } from "@/lib/genlayer";

export default function ActivityPage() {
  const { client, address } = useWallet();
  const [activity, setActivity] = useState<WalletActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!client || !address) return;
    async function load() {
      setLoading(true);
      try {
        const raw = await getWalletActivity(client!, address!);
        setActivity((raw as unknown as WalletActivity[]) ?? []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [client, address]);

  if (!address) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <Shield size={40} className="mx-auto text-signal-orange" />
        <h2 className="font-display font-bold text-2xl text-survey-white">Connect wallet</h2>
        <p className="text-concrete">Your wallet activity requires a connected wallet.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <Activity size={20} className="text-signal-orange" />
        <div>
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Wallet</p>
          <h1 className="font-display font-bold text-2xl text-survey-white">Activity Log</h1>
        </div>
      </div>

      {/* Contract link */}
      <div className="mb-6">
        <a
          href={explorerContractUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-mono text-grid-cyan hover:underline"
        >
          View contract on GenLayer Explorer →
        </a>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-steel/50 rounded animate-pulse" />
          ))}
        </div>
      ) : activity.length === 0 ? (
        <div className="text-center py-16 text-concrete">
          <p className="font-display font-semibold mb-2">No activity yet</p>
          <Link href="/create" className="text-sm text-signal-orange hover:underline">
            Submit your first case →
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {[...activity].reverse().map((a) => (
            <Link
              key={a.case_id}
              href={`/cases/${a.case_id}`}
              className="flex items-center gap-4 p-4 rounded border border-signal-orange/10 bg-steel/30 hover:bg-steel/60 transition-colors"
            >
              <span className="text-xl">{infrastructureIcon(a.infrastructure_type)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-survey-white font-medium truncate">{a.title}</p>
                <p className="text-xs text-concrete font-mono mt-0.5">
                  #{a.case_id} · {a.issue_category?.replace(/_/g, " ")} · {formatTsTime(a.submitted_at)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`status-pill text-[10px] ${statusColor(a.status)}`}>
                  {labelify(a.status)}
                </span>
                {a.visibility_mode === "private" && (
                  <span className="text-[10px] font-mono text-concrete/50">PRIVATE</span>
                )}
                <ChevronRight size={14} className="text-concrete/40" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
