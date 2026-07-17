// ─── Enum types ───────────────────────────────────────────────────────────────

export type InfrastructureType =
  | "road" | "bridge" | "drainage" | "power" | "water" | "telecom" | "rail"
  | "public_building" | "school_facility" | "hospital_facility" | "market_facility"
  | "waste_system" | "streetlight" | "port_or_maritime" | "unknown_or_mixed";

export type IssueCategory =
  | "surface_damage" | "structural_concern" | "drainage_failure" | "flooding"
  | "utility_outage" | "erosion" | "blocked_access" | "safety_hazard"
  | "milestone_claim" | "delayed_project" | "poor_workmanship"
  | "missing_documentation" | "public_update_check" | "maintenance_priority"
  | "emergency_signal";

export type ReviewFocus =
  | "severity_triage" | "repair_priority" | "milestone_confidence"
  | "public_update_alignment" | "evidence_completeness" | "outage_impact"
  | "drainage_cause_signal" | "safety_escalation" | "contractor_claim_review"
  | "maintenance_readiness" | "specialist_inspection_need";

export type CaseStatus =
  | "submitted" | "under_review" | "monitor" | "schedule_repair"
  | "urgent_action" | "emergency_escalation" | "milestone_confirmed"
  | "milestone_partial" | "milestone_disputed" | "insufficient_evidence"
  | "specialist_review_required" | "withdrawn" | "archived";

export type CaseClassification =
  | "monitor" | "routine_maintenance" | "schedule_repair" | "urgent_action"
  | "emergency_escalation" | "milestone_confirmed" | "milestone_partial"
  | "milestone_disputed" | "no_issue_supported" | "insufficient_evidence"
  | "specialist_review_required";

export type RiskTier = "low" | "medium" | "high" | "critical" | "unknown";
export type Urgency  = "low" | "moderate" | "urgent" | "emergency" | "unknown";
export type EvidenceQuality = "strong" | "medium" | "weak" | "missing";
export type MilestoneConfidence = "complete" | "partial" | "disputed" | "unverifiable" | "not_applicable";
export type PublicUpdateAlignment = "aligned" | "partially_aligned" | "contradicted" | "unclear" | "not_applicable";
export type SpecialistInspectionNeed = "not_needed" | "recommended" | "required" | "emergency_required" | "unclear";
export type RequiredAction =
  | "none" | "monitor_condition" | "request_more_evidence"
  | "schedule_routine_maintenance" | "schedule_specialist_inspection"
  | "escalate_to_agency" | "escalate_emergency" | "verify_contractor_claim"
  | "dispute_public_completion_claim" | "update_public_report"
  | "block_completion_status" | "reopen_milestone_review" | "provide_location_details";

export type VisibilityMode = "public" | "private";
export type NoteType = "reviewer_comment" | "missing_evidence" | "contractor_claim" | "agency_update" | "operational";
export type NoteVisibility = "owner_only" | "shared" | "public";

// ─── Data models ─────────────────────────────────────────────────────────────

export interface InfrastructureCase {
  case_id: number;
  owner: string;
  title: string;
  infrastructure_type: InfrastructureType;
  issue_category: IssueCategory;
  review_focus: ReviewFocus;
  location_summary: string;
  reported_condition: string;
  claimed_status: string;
  chain_of_responsibility: string;
  public_evidence_urls: string[];
  image_urls: string[];
  pdf_report_urls: string[];
  public_agency_urls: string[];
  contractor_milestone_urls: string[];
  weather_or_event_context: string;
  safety_concern_summary: string;
  private_evidence_commitment_hash: string;
  visibility_mode: VisibilityMode;
  status: CaseStatus;
  created_at: number;
  submitted_at: number;
  latest_verdict_id: number;
  latest_manual_verdict_id: number;
}

export interface ReviewNote {
  note_id: number;
  case_id: number;
  author: string;
  note_type: NoteType;
  note_summary: string;
  visibility: NoteVisibility;
  created_at: number;
}

export interface InfrastructureVerdict {
  verdict_id: number;
  case_id: number;
  source: "consensus" | "manual";
  case_classification: CaseClassification;
  risk_tier: RiskTier;
  urgency: Urgency;
  evidence_quality: EvidenceQuality;
  milestone_confidence: MilestoneConfidence;
  public_update_alignment: PublicUpdateAlignment;
  specialist_inspection_need: SpecialistInspectionNeed;
  required_action: RequiredAction;
  confidence: number;
  short_reason: string;
  created_at: number;
}

export interface WalletActivity {
  case_id: number;
  title: string;
  status: CaseStatus;
  submitted_at: number;
  latest_verdict_id: number;
  infrastructure_type: InfrastructureType;
  issue_category: IssueCategory;
  visibility_mode: VisibilityMode;
}

export interface AdminMonitorStats {
  total_cases: number;
  public_cases: number;
  private_cases: number;
  pending_verdicts: number;
  stuck_reviews: number;
  verdict_count: number;
  status_distribution: Record<string, number>;
  risk_distribution: Record<string, number>;
  urgency_distribution: Record<string, number>;
}
