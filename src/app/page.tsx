import Link from "next/link";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import {
  Shield, ArrowRight, Zap, FileText, AlertTriangle, CheckCircle,
  BarChart3, MapPin, HardHat, Building2
} from "lucide-react";

const SAMPLE_VERDICT = {
  case_classification: "urgent_action",
  risk_tier: "high",
  urgency: "urgent",
  evidence_quality: "medium",
  milestone_confidence: "not_applicable",
  public_update_alignment: "unclear",
  specialist_inspection_need: "recommended",
  required_action: "schedule_specialist_inspection",
  confidence: 80,
  short_reason: "Images suggest worsening road failure near drainage, but location and inspection evidence are incomplete.",
};

const USE_CASES = [
  {
    icon: "🛣",
    title: "Road Damage Severity Review",
    desc: "Residents submit road photos after flooding. Span judges whether damage appears low, medium, high, or critical risk.",
  },
  {
    icon: "🌉",
    title: "Bridge Concern Triage",
    desc: "A local team submits images and inspection notes. Span classifies whether evidence suggests routine monitoring or urgent escalation.",
  },
  {
    icon: "🏗",
    title: "Public Works Milestone Verification",
    desc: "A contractor claims a drainage project is complete. GenLayer judges milestone confidence as complete, partial, disputed, or unverifiable.",
  },
  {
    icon: "⚡",
    title: "Utility Outage Classification",
    desc: "Users submit public outage notices, photos, and location summaries. Span judges whether impact appears isolated, localised, or widespread.",
  },
  {
    icon: "🌊",
    title: "Flood Drainage Failure",
    desc: "A community submits blocked drainage photos, rainfall context, and road-flooding evidence. Span classifies likely issue category and urgency.",
  },
  {
    icon: "📋",
    title: "Civic Proof Page",
    desc: "A public agency or NGO publishes a sanitized proof page showing case status, evidence quality, urgency, and next action.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-asphalt">
      {/* Hero */}
      <section className="relative overflow-hidden grid-overlay">
        <div className="absolute inset-0 bg-gradient-to-b from-signal-orange/5 via-transparent to-transparent" />
        <div className="relative max-w-6xl mx-auto px-4 py-28 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-signal-orange/30 bg-signal-orange/10 text-xs font-mono text-signal-orange mb-8">
            <Shield size={11} />
            GENLAYER STUDIONET · INFRASTRUCTURE EVIDENCE PROTOCOL
          </div>
          <h1 className="font-display font-bold text-5xl md:text-7xl text-survey-white mb-6 leading-tight">
            Public infrastructure needs<br />
            <span className="gradient-text">evidence, not noise.</span>
          </h1>
          <p className="text-concrete text-lg md:text-xl max-w-3xl mx-auto mb-10 leading-relaxed">
            Submit road damage, bridge concerns, utility outages, public works updates, PDFs, images, and milestone claims.
            Span uses GenLayer consensus to classify risk, urgency, evidence quality, and next action.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/create"
              className="flex items-center gap-2 px-6 py-3 bg-signal-orange text-asphalt font-display font-semibold rounded hover:bg-signal-orange/90 transition-colors"
            >
              Submit an Infrastructure Case
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/explore"
              className="flex items-center gap-2 px-6 py-3 border border-survey-white/20 text-survey-white rounded hover:bg-steel transition-colors"
            >
              Explore Public Cases
            </Link>
          </div>
        </div>
      </section>

      {/* Why infrastructure evidence fails */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-3">
              The Problem
            </p>
            <h2 className="font-display font-bold text-3xl text-survey-white mb-6">
              Infrastructure does not fail only when a bridge collapses.
            </h2>
            <p className="text-concrete mb-6 leading-relaxed">
              It fails earlier, in smaller signals — potholes spreading, drainage channels blocked after rain, a contractor
              claiming a milestone completed without convincing evidence.
            </p>
            <p className="text-concrete leading-relaxed">
              Most systems can collect complaints. Very few can judge the evidence.
              <span className="text-signal-orange"> Span turns infrastructure evidence into a GenLayer consensus primitive.</span>
            </p>
          </div>
          <div className="space-y-3">
            {[
              "Potholes spreading across a road",
              "Drainage channels blocked after rain",
              "Contractor claiming milestone without evidence",
              "Public works update saying '90% complete'",
              "Inspection PDFs showing unresolved defects",
              "Photos contradicting a contractor's progress claim",
            ].map((item) => (
              <div key={item} className="flex items-start gap-3 p-3 rounded border border-hazard-red/10 bg-hazard-red/5">
                <AlertTriangle size={13} className="text-hazard-red mt-0.5 flex-shrink-0" />
                <p className="text-sm text-concrete">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How cases work */}
      <section className="bg-steel/50 py-20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-3">
              How It Works
            </p>
            <h2 className="font-display font-bold text-3xl text-survey-white">
              Infrastructure Cases — the core primitive
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                icon: <FileText size={20} />,
                title: "Submit Evidence",
                desc: "Submit photos, PDFs, public agency links, contractor milestone URLs, and condition notes. Span accepts all evidence types.",
              },
              {
                step: "02",
                icon: <Zap size={20} />,
                title: "GenLayer Judges",
                desc: "GenLayer validators independently evaluate the evidence and reach consensus on risk, urgency, evidence quality, and required action.",
              },
              {
                step: "03",
                icon: <CheckCircle size={20} />,
                title: "Canonical Verdict",
                desc: "A bounded canonical JSON verdict is stored on-chain. Public proof pages expose only sanitized, intentionally public information.",
              },
            ].map((s) => (
              <div key={s.step} className="panel p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-4xl font-bold text-signal-orange/20">{s.step}</span>
                  <span className="text-signal-orange">{s.icon}</span>
                </div>
                <h3 className="font-display font-semibold text-survey-white">{s.title}</h3>
                <p className="text-concrete text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use cases */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-3">
            Use Cases
          </p>
          <h2 className="font-display font-bold text-3xl text-survey-white">
            What Span classifies
          </h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {USE_CASES.map((uc) => (
            <div key={uc.title} className="case-plate p-5 space-y-2">
              <span className="text-2xl">{uc.icon}</span>
              <h3 className="font-display font-semibold text-survey-white text-sm">{uc.title}</h3>
              <p className="text-concrete text-xs leading-relaxed">{uc.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sample verdict */}
      <section className="bg-steel/50 py-20">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-10">
            <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-3">
              Sample Verdict
            </p>
            <h2 className="font-display font-bold text-3xl text-survey-white">
              What GenLayer returns
            </h2>
          </div>
          <div className="panel-cyan p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 rounded-full bg-grid-cyan siren-pulse-slow" />
              <p className="text-xs font-mono text-grid-cyan">CANONICAL INFRASTRUCTURE VERDICT</p>
            </div>
            <pre className="text-xs font-mono text-concrete overflow-x-auto leading-relaxed">
              {JSON.stringify(SAMPLE_VERDICT, null, 2)}
            </pre>
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <p className="text-xs font-mono text-signal-orange uppercase tracking-widest mb-3">
            Roles
          </p>
          <h2 className="font-display font-bold text-3xl text-survey-white">
            Who uses Span
          </h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: <MapPin size={18} />, role: "Citizens & Residents", desc: "Submit road damage, drainage failures, and outage reports." },
            { icon: <HardHat size={18} />, role: "Contractors", desc: "Submit milestone evidence and progress documentation." },
            { icon: <Building2 size={18} />, role: "Agencies & NGOs", desc: "Publish public works updates and manage public proof pages." },
            { icon: <BarChart3 size={18} />, role: "Inspectors", desc: "Submit inspection PDFs, flag missing evidence, review case rooms." },
          ].map((r) => (
            <div key={r.role} className="panel p-5 space-y-3">
              <div className="text-signal-orange">{r.icon}</div>
              <h3 className="font-display font-semibold text-survey-white text-sm">{r.role}</h3>
              <p className="text-concrete text-xs">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 border-t border-signal-orange/10">
        <div className="max-w-4xl mx-auto px-4 text-center space-y-8">
          <h2 className="font-display font-bold text-4xl text-survey-white">
            Start your infrastructure case
          </h2>
          <p className="text-concrete text-lg">
            Evidence in, consensus verdict out. No noise, no guesswork.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/create"
              className="flex items-center gap-2 px-8 py-3 bg-signal-orange text-asphalt font-display font-semibold rounded hover:bg-signal-orange/90 transition-colors"
            >
              Submit a Case <ArrowRight size={16} />
            </Link>
            <Link
              href="/explore"
              className="flex items-center gap-2 px-8 py-3 border border-survey-white/20 text-survey-white rounded hover:bg-steel transition-colors"
            >
              View Public Cases
            </Link>
          </div>
          <div className="pt-4">
            <SafetyDisclaimer />
          </div>
        </div>
      </section>
    </div>
  );
}
