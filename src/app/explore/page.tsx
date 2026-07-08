"use client";

import { useEffect, useState } from "react";
import { getClient } from "@/lib/genlayer";
import { getPublicCases, getCaseVerdict } from "@/lib/genlayer";
import { SpanCasePlate } from "@/components/SpanCasePlate";
import type { InfrastructureCase, InfrastructureVerdict } from "@/lib/types";
import { Search, Filter, Radio } from "lucide-react";
import { labelify } from "@/lib/utils";

const INFRA_TYPES = [
  "all", "road", "bridge", "drainage", "power", "water", "telecom", "rail",
  "public_building", "waste_system", "streetlight", "port_or_maritime",
];

export default function ExplorePage() {
  const [cases, setCases] = useState<InfrastructureCase[]>([]);
  const [verdicts, setVerdicts] = useState<Record<number, InfrastructureVerdict>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const client = getClient();
        const raw = await getPublicCases(client);
        const caseList = (raw as unknown as InfrastructureCase[]) ?? [];
        setCases(caseList);

        const vMap: Record<number, InfrastructureVerdict> = {};
        for (const c of caseList) {
          if (c.latest_verdict_id && c.latest_verdict_id > 0) {
            try {
              const v = await getCaseVerdict(client, c.latest_verdict_id);
              vMap[c.case_id] = v as unknown as InfrastructureVerdict;
            } catch {
              // verdict not yet available
            }
          }
        }
        setVerdicts(vMap);
      } catch (err) {
        console.error("Failed to load public cases:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = cases.filter((c) => {
    const matchType = filterType === "all" || c.infrastructure_type === filterType;
    const matchSearch =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.issue_category?.includes(search.toLowerCase()) ||
      c.location_summary?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-2">
          <Radio size={14} className="text-signal-orange" />
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">
            Public Infrastructure Cases
          </p>
        </div>
        <h1 className="font-display font-bold text-3xl text-survey-white">
          Damage Radar
        </h1>
        <p className="text-concrete text-sm mt-2">
          All publicly submitted infrastructure cases with GenLayer verdicts.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-concrete" />
          <input
            type="text"
            placeholder="Search cases, locations, categories…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-4 py-2 bg-steel border border-signal-orange/20 rounded text-sm text-survey-white placeholder-concrete/60 focus:outline-none focus:border-signal-orange/50"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={13} className="text-concrete" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-steel border border-signal-orange/20 rounded px-3 py-2 text-sm text-concrete focus:outline-none focus:border-signal-orange/50"
          >
            {INFRA_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "all" ? "All Types" : labelify(t)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Count */}
      <p className="text-xs font-mono text-concrete mb-4">
        {loading ? "Loading…" : `${filtered.length} case(s) found`}
      </p>

      {/* Cases grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 bg-steel/50 rounded animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-concrete">
          <p className="font-display font-semibold text-xl mb-2">No cases found</p>
          <p className="text-sm">No public infrastructure cases match your filters.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((c) => (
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
