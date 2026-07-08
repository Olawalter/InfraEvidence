"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useWallet } from "@/context/WalletContext";
import { getCase, getReviewNotes, addReviewNote, waitForFinalized } from "@/lib/genlayer";
import type { InfrastructureCase, ReviewNote } from "@/lib/types";
import { useToast } from "@/components/ui/Toaster";
import { ExplorerLinkCard } from "@/components/ExplorerLinkCard";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import { formatTsTime, labelify } from "@/lib/utils";
import { Lock, PlusCircle, FileText, ArrowLeft } from "lucide-react";

const NOTE_TYPES = ["reviewer_comment", "missing_evidence", "contractor_claim", "agency_update", "operational"];
const NOTE_VISIBILITY = ["owner_only", "shared", "public"];

export default function CaseRoomPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const router = useRouter();
  const { client, address } = useWallet();
  const { toast } = useToast();

  const [caseData, setCaseData] = useState<InfrastructureCase | null>(null);
  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const [noteType, setNoteType] = useState("reviewer_comment");
  const [noteSummary, setNoteSummary] = useState("");
  const [noteVisibility, setNoteVisibility] = useState("owner_only");

  const isOwner = address && caseData && address === caseData.owner;

  async function loadRoom() {
    if (!address) return;
    setLoading(true);
    try {
      const cl = client!;
      const c = (await getCase(cl, Number(caseId))) as unknown as InfrastructureCase;
      setCaseData(c);

      if (c.owner !== address) {
        toast({ title: "Access denied — case room is role-gated", variant: "error" });
        router.push(`/cases/${caseId}`);
        return;
      }

      const rawNotes = await getReviewNotes(cl, Number(caseId), address);
      setNotes((rawNotes as unknown as ReviewNote[]) ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (client && address) loadRoom(); }, [client, address, caseId]);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!client || !isOwner) return;
    setPending(true);
    try {
      const hash = await addReviewNote(client, Number(caseId), noteType, noteSummary, noteVisibility);
      setTxHash(hash as string);
      await waitForFinalized(client, hash as string);
      toast({ title: "Note added", variant: "success" });
      setNoteSummary("");
      await loadRoom();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      toast({ title: "Error", description: msg, variant: "error" });
    } finally {
      setPending(false);
    }
  }

  if (!address) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <Lock size={40} className="mx-auto text-signal-orange" />
        <h2 className="font-display font-bold text-2xl text-survey-white">Case Room — Role-Gated</h2>
        <p className="text-concrete">Connect your wallet to access the case room.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="space-y-4">
          <div className="h-8 w-48 bg-steel rounded animate-pulse" />
          <div className="h-40 bg-steel rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-concrete">
        <p className="font-display text-xl">Case not found</p>
      </div>
    );
  }

  const noteVisColor: Record<string, string> = {
    owner_only: "text-signal-orange",
    shared: "text-warning-amber",
    public: "text-repair-green",
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <button onClick={() => router.back()} className="flex items-center gap-1 text-xs text-concrete hover:text-survey-white mb-6">
        <ArrowLeft size={12} /> Back to Case
      </button>

      {/* Header */}
      <div className="panel p-6 mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Lock size={14} className="text-signal-orange" />
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Case Room — Private</p>
        </div>
        <h1 className="font-display font-bold text-2xl text-survey-white">{caseData.title}</h1>
        <p className="text-xs text-concrete mt-1 font-mono">
          Case #{caseData.case_id} · {caseData.infrastructure_type?.replace(/_/g, " ")}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Notes list */}
        <div className="space-y-4">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Review Notes</p>
          {notes.length === 0 ? (
            <div className="panel p-8 text-center">
              <FileText size={28} className="mx-auto text-concrete/40 mb-3" />
              <p className="text-concrete text-sm">No notes yet. Add internal comments, missing evidence flags, or contractor claim notes.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((n) => (
                <div key={n.note_id} className="panel p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-concrete uppercase tracking-wider">
                      {n.note_type?.replace(/_/g, " ")}
                    </span>
                    <span className={`text-[10px] font-mono ${noteVisColor[n.visibility] ?? "text-concrete"}`}>
                      {n.visibility}
                    </span>
                  </div>
                  <p className="text-sm text-survey-white">{n.note_summary}</p>
                  <p className="text-[10px] text-concrete/60 font-mono">{formatTsTime(n.created_at)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add note */}
        <div className="space-y-4">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest">Add Note</p>
          <form onSubmit={handleAddNote} className="panel p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-concrete uppercase tracking-wider">Note Type</label>
              <select
                value={noteType}
                onChange={(e) => setNoteType(e.target.value)}
                className="w-full px-3 py-2 bg-steel border border-signal-orange/20 rounded text-sm text-survey-white"
              >
                {NOTE_TYPES.map((t) => (
                  <option key={t} value={t}>{labelify(t)}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-concrete uppercase tracking-wider">Visibility</label>
              <div className="flex gap-2">
                {NOTE_VISIBILITY.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setNoteVisibility(v)}
                    className={`flex-1 py-1.5 text-xs rounded border transition-colors ${
                      noteVisibility === v
                        ? "border-signal-orange bg-signal-orange/10 text-signal-orange"
                        : "border-concrete/20 text-concrete hover:border-concrete/40"
                    }`}
                  >
                    {v.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-concrete/60">
                owner_only = private · shared = reviewers · public = visible to all
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono text-concrete uppercase tracking-wider">Note Summary</label>
              <textarea
                value={noteSummary}
                onChange={(e) => setNoteSummary(e.target.value)}
                required
                minLength={5}
                maxLength={2000}
                rows={4}
                placeholder="Add internal comments, missing evidence flags, contractor claim notes, or operational next steps…"
                className="w-full px-3 py-2 bg-steel border border-signal-orange/20 rounded text-sm text-survey-white placeholder-concrete/40 focus:outline-none focus:border-signal-orange/50 resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-signal-orange text-asphalt font-display font-semibold text-sm rounded hover:bg-signal-orange/90 disabled:opacity-50 transition-colors"
            >
              <PlusCircle size={13} />
              {pending ? "Submitting…" : "Add Note"}
            </button>

            {txHash && <ExplorerLinkCard txHash={txHash} />}
          </form>

          <SafetyDisclaimer />
        </div>
      </div>
    </div>
  );
}
