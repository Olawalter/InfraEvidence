"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWallet } from "@/context/WalletContext";
import { submitCase, waitForFinalized } from "@/lib/genlayer";
import { useToast } from "@/components/ui/Toaster";
import { ExplorerLinkCard } from "@/components/ExplorerLinkCard";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import { PlusCircle, Trash2, AlertTriangle, Shield } from "lucide-react";

const INFRASTRUCTURE_TYPES = [
  "road","bridge","drainage","power","water","telecom","rail",
  "public_building","school_facility","hospital_facility","market_facility",
  "waste_system","streetlight","port_or_maritime","unknown_or_mixed",
];

const ISSUE_CATEGORIES = [
  "surface_damage","structural_concern","drainage_failure","flooding",
  "utility_outage","erosion","blocked_access","safety_hazard",
  "milestone_claim","delayed_project","poor_workmanship",
  "missing_documentation","public_update_check","maintenance_priority","emergency_signal",
];

const REVIEW_FOCUS = [
  "severity_triage","repair_priority","milestone_confidence",
  "public_update_alignment","evidence_completeness","outage_impact",
  "drainage_cause_signal","safety_escalation","contractor_claim_review",
  "maintenance_readiness","specialist_inspection_need",
];

function UrlManager({ label, urls, onChange }: {
  label: string; urls: string[]; onChange: (u: string[]) => void;
}) {
  const add = () => onChange([...urls, ""]);
  const remove = (i: number) => onChange(urls.filter((_, idx) => idx !== i));
  const update = (i: number, v: string) => onChange(urls.map((u, idx) => idx === i ? v : u));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-mono text-concrete uppercase tracking-wider">{label}</label>
        <button type="button" onClick={add} className="flex items-center gap-1 text-xs text-grid-cyan hover:text-survey-white">
          <PlusCircle size={11} /> Add URL
        </button>
      </div>
      {urls.map((url, i) => (
        <div key={i} className="flex gap-2">
          <input
            type="url"
            value={url}
            onChange={(e) => update(i, e.target.value)}
            placeholder="https://…"
            className="flex-1 px-3 py-1.5 bg-steel border border-signal-orange/20 rounded text-xs text-survey-white placeholder-concrete/40 focus:outline-none focus:border-signal-orange/50"
          />
          <button type="button" onClick={() => remove(i)} className="text-hazard-red/60 hover:text-hazard-red">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
      {urls.length === 0 && (
        <p className="text-xs text-concrete/40 font-mono">No URLs added</p>
      )}
    </div>
  );
}

function SelectField({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-mono text-concrete uppercase tracking-wider">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 bg-steel border border-signal-orange/20 rounded text-sm text-survey-white focus:outline-none focus:border-signal-orange/50"
        required
      >
        <option value="">Select…</option>
        {options.map((o) => (
          <option key={o} value={o}>{o.replace(/_/g, " ")}</option>
        ))}
      </select>
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder, rows = 3, required = false }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; rows?: number; required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-mono text-concrete uppercase tracking-wider">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        required={required}
        className="w-full px-3 py-2 bg-steel border border-signal-orange/20 rounded text-sm text-survey-white placeholder-concrete/40 focus:outline-none focus:border-signal-orange/50 resize-y"
      />
    </div>
  );
}

export default function CreateCasePage() {
  const { client, address } = useWallet();
  const router = useRouter();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [infraType, setInfraType] = useState("");
  const [issueCategory, setIssueCategory] = useState("");
  const [reviewFocus, setReviewFocus] = useState("");
  const [locationSummary, setLocationSummary] = useState("");
  const [reportedCondition, setReportedCondition] = useState("");
  const [claimedStatus, setClaimedStatus] = useState("");
  const [chainOfResponsibility, setChainOfResponsibility] = useState("");
  const [weatherContext, setWeatherContext] = useState("");
  const [safetyConcern, setSafetyConcern] = useState("");
  const [privateHash, setPrivateHash] = useState("");
  const [visibilityMode, setVisibilityMode] = useState<"public" | "private">("private");

  const [publicEvidence, setPublicEvidence] = useState<string[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [pdfUrls, setPdfUrls] = useState<string[]>([]);
  const [agencyUrls, setAgencyUrls] = useState<string[]>([]);
  const [contractorUrls, setContractorUrls] = useState<string[]>([]);

  const [pending, setPending] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!client || !address) {
      return toast({ title: "Connect wallet first", variant: "error" });
    }
    if (!infraType || !issueCategory || !reviewFocus) {
      return toast({ title: "Select all required fields", variant: "error" });
    }

    setPending(true);
    try {
      const hash = await submitCase(client, {
        title,
        infrastructure_type: infraType,
        issue_category: issueCategory,
        review_focus: reviewFocus,
        location_summary: locationSummary,
        reported_condition: reportedCondition,
        claimed_status: claimedStatus,
        chain_of_responsibility: chainOfResponsibility,
        public_evidence_urls: publicEvidence.filter(Boolean),
        image_urls: imageUrls.filter(Boolean),
        pdf_report_urls: pdfUrls.filter(Boolean),
        public_agency_urls: agencyUrls.filter(Boolean),
        contractor_milestone_urls: contractorUrls.filter(Boolean),
        weather_or_event_context: weatherContext,
        safety_concern_summary: safetyConcern,
        private_evidence_commitment_hash: privateHash,
        visibility_mode: visibilityMode,
      });
      setTxHash(hash as string);
      toast({ title: "Case submitted — awaiting confirmation", description: `Tx: ${(hash as string).slice(0, 12)}…` });
      await waitForFinalized(client, hash as string);
      toast({ title: "Case confirmed on StudioNet", variant: "success" });
      router.push("/dashboard");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast({ title: "Submission failed", description: msg, variant: "error" });
    } finally {
      setPending(false);
    }
  }

  if (!address) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <Shield size={40} className="mx-auto text-signal-orange" />
        <h2 className="font-display font-bold text-2xl text-survey-white">Connect your wallet</h2>
        <p className="text-concrete">You need a connected wallet to submit an infrastructure case.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-8">
        <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-2">
          Infrastructure Evidence Protocol
        </p>
        <h1 className="font-display font-bold text-3xl text-survey-white">Submit Infrastructure Case</h1>
        <p className="text-concrete text-sm mt-2">
          All evidence is stored on GenLayer StudioNet. Private visibility hides your case from public view.
        </p>
      </div>

      {/* Privacy warning */}
      {visibilityMode === "public" && (
        <div className="flex items-start gap-3 p-4 mb-6 rounded border border-warning-amber/30 bg-warning-amber/5">
          <AlertTriangle size={14} className="text-warning-amber mt-0.5" />
          <p className="text-xs text-warning-amber">
            Public visibility exposes your case title, location summary, evidence URLs, and verdict to all viewers.
            Do not include sensitive or private location data in public cases.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic info */}
        <div className="panel p-6 space-y-5">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Case Details</p>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-concrete uppercase tracking-wider">Case Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pothole cluster on Main St near railway bridge"
              required
              minLength={5}
              maxLength={150}
              className="w-full px-3 py-2 bg-steel border border-signal-orange/20 rounded text-sm text-survey-white placeholder-concrete/40 focus:outline-none focus:border-signal-orange/50"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <SelectField label="Infrastructure Type *" value={infraType} onChange={setInfraType} options={INFRASTRUCTURE_TYPES} />
            <SelectField label="Issue Category *" value={issueCategory} onChange={setIssueCategory} options={ISSUE_CATEGORIES} />
            <SelectField label="Review Focus *" value={reviewFocus} onChange={setReviewFocus} options={REVIEW_FOCUS} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-concrete uppercase tracking-wider">Visibility *</label>
            <div className="flex gap-3">
              {(["private", "public"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVisibilityMode(v)}
                  className={`flex-1 py-2 text-sm rounded border transition-colors ${
                    visibilityMode === v
                      ? "border-signal-orange bg-signal-orange/10 text-signal-orange"
                      : "border-concrete/20 text-concrete hover:border-concrete/40"
                  }`}
                >
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Location and condition */}
        <div className="panel p-6 space-y-5">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Location & Condition</p>

          <TextArea
            label="Location Summary *"
            value={locationSummary}
            onChange={setLocationSummary}
            placeholder="Describe the location without exact private addresses (10–500 chars)"
            rows={2}
            required
          />
          <TextArea
            label="Reported Condition *"
            value={reportedCondition}
            onChange={setReportedCondition}
            placeholder="Describe the infrastructure condition in detail (10–2000 chars)"
            rows={4}
            required
          />
          <TextArea
            label="Claimed Status"
            value={claimedStatus}
            onChange={setClaimedStatus}
            placeholder="e.g. 'Contractor claims 90% complete', 'Under scheduled maintenance'"
            rows={2}
          />
          <TextArea
            label="Chain of Responsibility"
            value={chainOfResponsibility}
            onChange={setChainOfResponsibility}
            placeholder="e.g. City Public Works Dept → Acme Contractors Ltd"
            rows={2}
          />
          <TextArea
            label="Weather / Event Context"
            value={weatherContext}
            onChange={setWeatherContext}
            placeholder="e.g. Heavy rainfall in last 48 hrs, seasonal flooding"
            rows={2}
          />
          <TextArea
            label="Safety Concern Summary"
            value={safetyConcern}
            onChange={setSafetyConcern}
            placeholder="Any immediate safety concerns (not a substitute for emergency services)"
            rows={2}
          />
        </div>

        {/* Evidence */}
        <div className="panel p-6 space-y-5">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Evidence URLs</p>
          <p className="text-xs text-concrete">
            Add publicly accessible URLs only. Do not add private file links — they will be visible on-chain.
          </p>
          <UrlManager label="Public Evidence URLs" urls={publicEvidence} onChange={setPublicEvidence} />
          <UrlManager label="Image URLs" urls={imageUrls} onChange={setImageUrls} />
          <UrlManager label="PDF Report URLs" urls={pdfUrls} onChange={setPdfUrls} />
          <UrlManager label="Public Agency Update URLs" urls={agencyUrls} onChange={setAgencyUrls} />
          <UrlManager label="Contractor Milestone URLs" urls={contractorUrls} onChange={setContractorUrls} />
        </div>

        {/* Private evidence hash */}
        <div className="panel p-6 space-y-3">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Private Evidence Commitment</p>
          <p className="text-xs text-concrete">
            Optionally commit a hash of private evidence (e.g. SHA-256 of a private document).
            The actual document is never stored on-chain.
          </p>
          <input
            type="text"
            value={privateHash}
            onChange={(e) => setPrivateHash(e.target.value)}
            placeholder="sha256:abc123… (optional)"
            className="w-full px-3 py-2 bg-steel border border-concrete/20 rounded text-xs font-mono text-concrete placeholder-concrete/30 focus:outline-none focus:border-signal-orange/40"
          />
        </div>

        <SafetyDisclaimer />

        {/* Submit */}
        <div className="space-y-3">
          <button
            type="submit"
            disabled={pending}
            className="w-full py-3 bg-signal-orange text-asphalt font-display font-bold text-base rounded hover:bg-signal-orange/90 disabled:opacity-50 transition-colors"
          >
            {pending ? "Submitting to StudioNet…" : "Submit Infrastructure Case"}
          </button>
          {txHash && <ExplorerLinkCard txHash={txHash} label="View submission on GenLayer Explorer" />}
        </div>
      </form>
    </div>
  );
}
