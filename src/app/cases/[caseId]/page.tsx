"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useWallet } from "@/context/WalletContext";
import { getClient } from "@/lib/genlayer";
import {
  getCase, getCaseVerdict, requestInfrastructureVerdict,
  withdrawCase, archiveCase, waitForAccepted, waitForFinalized,
} from "@/lib/genlayer";
import type { InfrastructureCase, InfrastructureVerdict } from "@/lib/types";
import { UrgencySirenRail } from "@/components/UrgencySirenRail";
import { EvidencePylonStack } from "@/components/EvidencePylonStack";
import { RepairPriorityGrid } from "@/components/RepairPriorityGrid";
import { MilestoneIntegrityMeter } from "@/components/MilestoneIntegrityMeter";
import { AgencyUpdateLens } from "@/components/AgencyUpdateLens";
import { SpecialistInspectionBeacon } from "@/components/SpecialistInspectionBeacon";
import { ExplorerLinkCard } from "@/components/ExplorerLinkCard";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import { useToast } from "@/components/ui/Toaster";
import { labelify, statusColor, infrastructureIcon, formatTsTime, shortAddress } from "@/lib/utils";
import {
  ArrowLeft, Zap, ArchiveIcon, XCircle, Clock, User, MapPin,
  Shield, ChevronRight, FileText,
} from "lucide-react";

export default function CaseDetailPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const router = useRouter();
  const { client, address } = useWallet();
  const { toast } = useToast();

  const [caseData, setCaseData] = useState<InfrastructureCase | null>(null);
  const [verdict, setVerdict] = useState<InfrastructureVerdict | null>(null);
  const [loading, setLoading] = useState(true);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const isOwner = address && caseData && address.toLowerCase() === caseData.owner?.toLowerCase();

  async function loadCase() {
    setLoading(true);
    try {
      const cl = client ?? getClient();
      const c = (await getCase(cl, Number(caseId))) as unknown as InfrastructureCase;
      setCaseData(c);
      if (c.latest_verdict_id > 0) {
        const v = await getCaseVerdict(cl, c.latest_verdict_id);
        setVerdict(v as unknown as InfrastructureVerdict);
      }
    } catch (err) {
      console.error("[loadCase]", err);
      toast({ title: "Failed to load case", description: err instanceof Error ? err.message : String(err), variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadCase(); }, [caseId, client]);

  async function handleRequestVerdict() {
    if (!client) return toast({ title: "Connect wallet first", variant: "error" });
    setPending(true);
    try {
      const hash = await requestInfrastructureVerdict(client, Number(caseId));
      setTxHash(hash as string);
      console.log("[verdict] tx submitted:", hash);
      toast({ title: "Verdict requested — awaiting consensus", description: `Tx: ${(hash as string).slice(0, 12)}…` });
      await waitForFinalized(client, hash as string);
      console.log("[verdict] tx finalized, reloading case");
      // Brief pause so the node state propagates before the read
      await new Promise<void>((r) => setTimeout(r, 2000));
      await loadCase();
      toast({ title: "Verdict finalized — panel updated", variant: "success" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[verdict] error:", err);
      toast({ title: "Verdict error", description: msg, variant: "error" });
    } finally {
      setPending(false);
    }
  }

  async function handleWithdraw() {
    if (!client || !isOwner) return;
    setPending(true);
    try {
      const hash = await withdrawCase(client, Number(caseId));
      setTxHash(hash as string);
      await waitForFinalized(client, hash as string);
      toast({ title: "Case withdrawn", variant: "success" });
      await loadCase();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast({ title: "Error", description: msg, variant: "error" });
    } finally {
      setPending(false);
    }
  }

  async function handleArchive() {
    if (!client || !isOwner) return;
    setPending(true);
    try {
      const hash = await archiveCase(client, Number(caseId));
      setTxHash(hash as string);
      await waitForFinalized(client, hash as string);
      toast({ title: "Case archived", variant: "success" });
      await loadCase();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast({ title: "Error", description: msg, variant: "error" });
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="space-y-4">
          <div className="h-8 w-48 bg-steel rounded animate-pulse" />
          <div className="h-48 bg-steel rounded animate-pulse" />
          <div className="h-48 bg-steel rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-concrete">
        <p className="font-display text-xl">Case not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      {/* Breadcrumb */}
      <button onClick={() => router.back()} className="flex items-center gap-1 text-xs text-concrete hover:text-survey-white mb-6">
        <ArrowLeft size={12} /> Back
      </button>

      {/* Case header */}
      <div className="panel p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{infrastructureIcon(caseData.infrastructure_type)}</span>
            <div>
              <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">
                CASE #{caseData.case_id} · {caseData.infrastructure_type?.replace(/_/g, " ")}
              </p>
              <h1 className="font-display font-bold text-2xl text-survey-white mt-1">
                {caseData.title}
              </h1>
            </div>
          </div>
          <span className={`status-pill ${statusColor(caseData.status)}`}>
            {labelify(caseData.status)}
          </span>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="infra-badge">{caseData.issue_category?.replace(/_/g, " ")}</span>
          <span className="text-xs px-2 py-0.5 rounded bg-steel border border-grid-cyan/20 text-grid-cyan font-mono">
            {caseData.review_focus?.replace(/_/g, " ")}
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-steel border border-concrete/20 text-concrete font-mono">
            {caseData.visibility_mode}
          </span>
        </div>

        {/* Meta */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-concrete">
          <div className="flex items-center gap-1.5">
            <MapPin size={11} />
            <span className="truncate">{caseData.location_summary}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <User size={11} />
            <span>{shortAddress(caseData.owner)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock size={11} />
            <span>{formatTsTime(caseData.submitted_at)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Shield size={11} />
            <span className="capitalize">{caseData.claimed_status || "—"}</span>
          </div>
        </div>
      </div>

      {/* Urgency siren if verdict */}
      {verdict && (
        <div className="mb-4">
          <UrgencySirenRail urgency={verdict.urgency} />
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Left column */}
        <div className="space-y-6">
          {/* Condition */}
          <div className="panel p-5 space-y-2">
            <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Reported Condition</p>
            <p className="text-concrete text-sm leading-relaxed">{caseData.reported_condition}</p>
          </div>

          {/* Weather / safety */}
          {(caseData.weather_or_event_context || caseData.safety_concern_summary) && (
            <div className="panel p-5 space-y-3">
              {caseData.weather_or_event_context && (
                <div>
                  <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-1">
                    Weather / Event Context
                  </p>
                  <p className="text-concrete text-sm">{caseData.weather_or_event_context}</p>
                </div>
              )}
              {caseData.safety_concern_summary && (
                <div>
                  <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-1">
                    Safety Concerns
                  </p>
                  <p className="text-concrete text-sm">{caseData.safety_concern_summary}</p>
                </div>
              )}
            </div>
          )}

          {/* Chain of responsibility */}
          {caseData.chain_of_responsibility && (
            <div className="panel p-5 space-y-2">
              <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">
                Chain of Responsibility
              </p>
              <p className="text-concrete text-sm">{caseData.chain_of_responsibility}</p>
            </div>
          )}

          {/* Evidence pylons */}
          <div className="panel p-5">
            <EvidencePylonStack
              publicEvidence={caseData.public_evidence_urls}
              images={caseData.image_urls}
              pdfs={caseData.pdf_report_urls}
              agencyUrls={caseData.public_agency_urls}
              contractorUrls={caseData.contractor_milestone_urls}
            />
          </div>
        </div>

        {/* Right column — verdict panel */}
        <div className="space-y-4">
          {verdict ? (
            <>
              <div className="panel p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-2 h-2 rounded-full bg-repair-green siren-pulse-slow" />
                  <p className="text-xs font-mono text-repair-green uppercase tracking-widest">
                    Verdict — FINALIZED
                  </p>
                </div>
                <div className="mb-4">
                  <p className="text-xs font-mono text-concrete mb-1 uppercase tracking-wider">Classification</p>
                  <p className="font-display font-bold text-xl text-signal-orange">
                    {labelify(verdict.case_classification)}
                  </p>
                </div>
                <RepairPriorityGrid
                  riskTier={verdict.risk_tier}
                  urgency={verdict.urgency}
                  requiredAction={verdict.required_action}
                  confidence={verdict.confidence}
                />
              </div>

              <div className="panel p-5 space-y-4">
                <MilestoneIntegrityMeter confidence={verdict.milestone_confidence} />
                <AgencyUpdateLens
                  alignment={verdict.public_update_alignment}
                  agencyUrls={caseData.public_agency_urls}
                />
                <SpecialistInspectionBeacon need={verdict.specialist_inspection_need} />
              </div>

              {/* Short reason */}
              {verdict.short_reason && (
                <div className="panel-cyan p-4">
                  <p className="text-xs font-mono text-grid-cyan uppercase tracking-wider mb-2">
                    Consensus Rationale
                  </p>
                  <p className="text-concrete text-sm leading-relaxed">{verdict.short_reason}</p>
                </div>
              )}

              {/* Evidence quality */}
              <div className="panel p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-mono text-concrete uppercase tracking-wider">Evidence Quality</p>
                  <span className={`text-sm font-mono font-bold uppercase ${
                    verdict.evidence_quality === "strong" ? "text-repair-green" :
                    verdict.evidence_quality === "medium" ? "text-warning-amber" :
                    verdict.evidence_quality === "weak" ? "text-signal-orange" : "text-hazard-red"
                  }`}>
                    {verdict.evidence_quality}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="panel p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full border-2 border-signal-orange/30 flex items-center justify-center mx-auto">
                <Zap size={20} className="text-signal-orange" />
              </div>
              <p className="font-display font-semibold text-survey-white">No verdict yet</p>
              <p className="text-concrete text-sm">
                {caseData.status === "under_review"
                  ? "Verdict is being processed by GenLayer validators…"
                  : "Request a GenLayer verdict to classify this case."}
              </p>
              {caseData.status === "under_review" && (
                <div className="flex items-center justify-center gap-2 text-warning-amber">
                  <Clock size={13} className="siren-pulse-slow" />
                  <span className="text-xs font-mono">Consensus in progress</span>
                </div>
              )}
            </div>
          )}

          {/* Owner actions */}
          {isOwner && (
            <div className="panel p-5 space-y-3">
              <p className="text-xs font-mono text-concrete uppercase tracking-wider mb-1">Owner Actions</p>

              {caseData.status !== "under_review" &&
               caseData.status !== "withdrawn" &&
               caseData.status !== "archived" && (
                <button
                  onClick={handleRequestVerdict}
                  disabled={pending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-signal-orange text-asphalt font-display font-semibold text-sm rounded hover:bg-signal-orange/90 disabled:opacity-50 transition-colors"
                >
                  <Zap size={13} />
                  {pending ? "Processing…" : "Request GenLayer Verdict"}
                </button>
              )}

              {caseData.status !== "withdrawn" && caseData.status !== "archived" && (
                <button
                  onClick={handleWithdraw}
                  disabled={pending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-hazard-red/30 text-hazard-red text-sm rounded hover:bg-hazard-red/10 disabled:opacity-50 transition-colors"
                >
                  <XCircle size={13} /> Withdraw Case
                </button>
              )}

              {caseData.status !== "archived" && (
                <button
                  onClick={handleArchive}
                  disabled={pending}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-concrete/20 text-concrete text-sm rounded hover:bg-steel disabled:opacity-50 transition-colors"
                >
                  <ArchiveIcon size={13} /> Archive
                </button>
              )}

              {caseData.status === "submitted" || caseData.status === "monitor" ? (
                <a
                  href={`/cases/${caseId}/room`}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-grid-cyan/30 text-grid-cyan text-sm rounded hover:bg-grid-cyan/10 transition-colors"
                >
                  <FileText size={13} /> Open Case Room
                  <ChevronRight size={12} />
                </a>
              ) : null}
            </div>
          )}

          {/* Explorer link */}
          {txHash && (
            <ExplorerLinkCard txHash={txHash} label="View transaction on explorer" />
          )}
        </div>
      </div>

      {/* Safety disclaimer */}
      <div className="mt-10">
        <SafetyDisclaimer />
      </div>
    </div>
  );
}
