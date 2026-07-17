# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
from genlayer import *
from datetime import datetime, timezone
import json

# ─── Valid enum sets ──────────────────────────────────────────────────────────

VALID_INFRASTRUCTURE_TYPES = {
    "road", "bridge", "drainage", "power", "water", "telecom", "rail",
    "public_building", "school_facility", "hospital_facility", "market_facility",
    "waste_system", "streetlight", "port_or_maritime", "unknown_or_mixed",
}

VALID_ISSUE_CATEGORIES = {
    "surface_damage", "structural_concern", "drainage_failure", "flooding",
    "utility_outage", "erosion", "blocked_access", "safety_hazard",
    "milestone_claim", "delayed_project", "poor_workmanship",
    "missing_documentation", "public_update_check", "maintenance_priority",
    "emergency_signal",
}

VALID_REVIEW_FOCUS = {
    "severity_triage", "repair_priority", "milestone_confidence",
    "public_update_alignment", "evidence_completeness", "outage_impact",
    "drainage_cause_signal", "safety_escalation", "contractor_claim_review",
    "maintenance_readiness", "specialist_inspection_need",
}

VALID_CASE_CLASSIFICATIONS = {
    "monitor", "routine_maintenance", "schedule_repair", "urgent_action",
    "emergency_escalation", "milestone_confirmed", "milestone_partial",
    "milestone_disputed", "no_issue_supported", "insufficient_evidence",
    "specialist_review_required",
}

VALID_RISK_TIERS      = {"low", "medium", "high", "critical", "unknown"}
VALID_URGENCY         = {"low", "moderate", "urgent", "emergency", "unknown"}
VALID_EVIDENCE_QUALITY = {"strong", "medium", "weak", "missing"}
VALID_MILESTONE_CONFIDENCE = {"complete", "partial", "disputed", "unverifiable", "not_applicable"}
VALID_PUBLIC_UPDATE_ALIGNMENT = {"aligned", "partially_aligned", "contradicted", "unclear", "not_applicable"}
VALID_SPECIALIST_INSPECTION_NEED = {"not_needed", "recommended", "required", "emergency_required", "unclear"}
VALID_REQUIRED_ACTIONS = {
    "none", "monitor_condition", "request_more_evidence",
    "schedule_routine_maintenance", "schedule_specialist_inspection",
    "escalate_to_agency", "escalate_emergency", "verify_contractor_claim",
    "dispute_public_completion_claim", "update_public_report",
    "block_completion_status", "reopen_milestone_review", "provide_location_details",
}

VALID_VISIBILITY_MODES  = {"public", "private"}
VALID_NOTE_TYPES        = {"reviewer_comment", "missing_evidence", "contractor_claim", "agency_update", "operational"}
VALID_NOTE_VISIBILITY   = {"owner_only", "shared", "public"}

# Fields that must agree between leader and validator
CANONICAL_FIELDS = [
    "case_classification", "risk_tier", "urgency", "evidence_quality",
    "milestone_confidence", "public_update_alignment",
    "specialist_inspection_need", "required_action",
]

# Classification → case status mapping
_CLASSIFICATION_STATUS = {
    "monitor":                  "monitor",
    "routine_maintenance":      "monitor",
    "schedule_repair":          "schedule_repair",
    "urgent_action":            "urgent_action",
    "emergency_escalation":     "emergency_escalation",
    "milestone_confirmed":      "milestone_confirmed",
    "milestone_partial":        "milestone_partial",
    "milestone_disputed":       "milestone_disputed",
    "no_issue_supported":       "monitor",
    "insufficient_evidence":    "insufficient_evidence",
    "specialist_review_required": "specialist_review_required",
}


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _now() -> int:
    return int(datetime.now(timezone.utc).timestamp())


def _validate_url(url: str) -> bool:
    return url.startswith("http://") or url.startswith("https://")


def _normalize_ai_str(val) -> str:
    """Coerce an AI-returned enum string to lowercase_underscore form."""
    if not isinstance(val, str):
        return str(val)
    return val.strip().lower().replace(" ", "_").replace("-", "_").replace(".", "")


def _strip_fences(raw: str) -> str:
    raw = raw.strip()
    if raw.startswith("```"):
        lines = raw.split("\n")
        raw = "\n".join(lines[1:] if len(lines) > 1 else lines)
        if raw.endswith("```"):
            raw = raw[:-3].strip()
        return raw
    # Extract JSON object if LLM added prose before/after
    start = raw.find("{")
    end = raw.rfind("}") + 1
    if start != -1 and end > start:
        return raw[start:end]
    return raw


# ─── Contract ─────────────────────────────────────────────────────────────────

class SpanProtocol(gl.Contract):
    # ── Counters ──────────────────────────────────────────────────────────────
    _case_counter:    u64
    _note_counter:    u64
    _verdict_counter: u64

    # ── Primary storage ───────────────────────────────────────────────────────
    _cases:    TreeMap[str, str]   # str(case_id)    -> JSON
    _verdicts: TreeMap[str, str]   # str(verdict_id) -> JSON
    _notes:    TreeMap[str, str]   # str(note_id)    -> JSON

    # ── Index maps ────────────────────────────────────────────────────────────
    _cases_by_owner: TreeMap[str, str]   # address         -> JSON list of case_ids
    _notes_by_case:  TreeMap[str, str]   # str(case_id)    -> JSON list of note_ids
    _public_case_ids: str                # JSON list of public case_ids

    def __init__(self) -> None:
        self._case_counter    = u64(0)
        self._note_counter    = u64(0)
        self._verdict_counter = u64(0)
        self._public_case_ids = "[]"

    # ── Internal loaders ──────────────────────────────────────────────────────

    def _load_case(self, case_id: int) -> dict:
        raw = self._cases.get(str(case_id), "")
        assert raw != "", f"Case {case_id} not found"
        return json.loads(raw)

    def _load_verdict(self, verdict_id: int) -> dict:
        raw = self._verdicts.get(str(verdict_id), "")
        assert raw != "", f"Verdict {verdict_id} not found"
        return json.loads(raw)

    def _sanitize_public(self, c: dict) -> dict:
        return {
            "case_id":            c["case_id"],
            "title":              c["title"],
            "infrastructure_type": c["infrastructure_type"],
            "issue_category":     c["issue_category"],
            "review_focus":       c["review_focus"],
            "location_summary":   c["location_summary"],
            "public_evidence_urls": c["public_evidence_urls"],
            "image_urls":         c["image_urls"],
            "public_agency_urls": c["public_agency_urls"],
            "status":             c["status"],
            "latest_verdict_id":  c["latest_verdict_id"],
            "submitted_at":       c["submitted_at"],
            "visibility_mode":    c["visibility_mode"],
        }

    # ══════════════════════════════════════════════════════════════════════════
    # Case Lifecycle
    # ══════════════════════════════════════════════════════════════════════════

    @gl.public.write
    def submit_case(
        self,
        title: str,
        infrastructure_type: str,
        issue_category: str,
        review_focus: str,
        location_summary: str,
        reported_condition: str,
        claimed_status: str,
        chain_of_responsibility: str,
        public_evidence_urls: list,
        image_urls: list,
        pdf_report_urls: list,
        public_agency_urls: list,
        contractor_milestone_urls: list,
        weather_or_event_context: str,
        safety_concern_summary: str,
        private_evidence_commitment_hash: str,
        visibility_mode: str,
    ) -> int:
        assert 5 <= len(title) <= 150, "Title must be 5–150 chars"
        assert infrastructure_type in VALID_INFRASTRUCTURE_TYPES, \
            f"Invalid infrastructure_type: {infrastructure_type}"
        assert issue_category in VALID_ISSUE_CATEGORIES, \
            f"Invalid issue_category: {issue_category}"
        assert review_focus in VALID_REVIEW_FOCUS, \
            f"Invalid review_focus: {review_focus}"
        assert 10 <= len(location_summary) <= 500, "location_summary must be 10–500 chars"
        assert 10 <= len(reported_condition) <= 2000, "reported_condition must be 10–2000 chars"
        assert visibility_mode in VALID_VISIBILITY_MODES, \
            f"Invalid visibility_mode: {visibility_mode}"

        for url in public_evidence_urls:
            if url:
                assert _validate_url(url), f"Invalid evidence URL: {url}"
        for url in image_urls:
            if url:
                assert _validate_url(url), f"Invalid image URL: {url}"
        for url in pdf_report_urls:
            if url:
                assert _validate_url(url), f"Invalid PDF URL: {url}"
        for url in public_agency_urls:
            if url:
                assert _validate_url(url), f"Invalid agency URL: {url}"
        for url in contractor_milestone_urls:
            if url:
                assert _validate_url(url), f"Invalid contractor URL: {url}"

        self._case_counter = u64(int(self._case_counter) + 1)
        case_id = int(self._case_counter)
        owner   = str(gl.message.sender_address)
        now     = _now()

        case = {
            "case_id":                        case_id,
            "owner":                          owner,
            "title":                          title,
            "infrastructure_type":            infrastructure_type,
            "issue_category":                 issue_category,
            "review_focus":                   review_focus,
            "location_summary":               location_summary,
            "reported_condition":             reported_condition,
            "claimed_status":                 claimed_status,
            "chain_of_responsibility":        chain_of_responsibility,
            "public_evidence_urls":           public_evidence_urls,
            "image_urls":                     image_urls,
            "pdf_report_urls":                pdf_report_urls,
            "public_agency_urls":             public_agency_urls,
            "contractor_milestone_urls":      contractor_milestone_urls,
            "weather_or_event_context":       weather_or_event_context,
            "safety_concern_summary":         safety_concern_summary,
            "private_evidence_commitment_hash": private_evidence_commitment_hash,
            "visibility_mode":                visibility_mode,
            "status":                         "submitted",
            "created_at":                     now,
            "submitted_at":                   now,
            "latest_verdict_id":              0,
            "latest_manual_verdict_id":       0,
        }
        self._cases[str(case_id)] = json.dumps(case)

        existing = json.loads(self._cases_by_owner.get(owner, "[]"))
        existing.append(case_id)
        self._cases_by_owner[owner] = json.dumps(existing)

        self._notes_by_case[str(case_id)] = "[]"

        if visibility_mode == "public":
            pub_ids = json.loads(self._public_case_ids)
            pub_ids.append(case_id)
            self._public_case_ids = json.dumps(pub_ids)

        return case_id

    @gl.public.write
    def withdraw_case(self, case_id: int) -> None:
        c = self._load_case(case_id)
        assert str(gl.message.sender_address) == c["owner"], "Only the case owner may withdraw"
        assert c["status"] not in {"withdrawn", "archived"}, \
            "Case is already withdrawn or archived"
        c["status"] = "withdrawn"
        self._cases[str(case_id)] = json.dumps(c)

    @gl.public.write
    def archive_case(self, case_id: int) -> None:
        c = self._load_case(case_id)
        assert str(gl.message.sender_address) == c["owner"], "Only the case owner may archive"
        assert c["status"] != "archived", "Case is already archived"
        c["status"] = "archived"
        self._cases[str(case_id)] = json.dumps(c)

    # ══════════════════════════════════════════════════════════════════════════
    # Review Notes
    # ══════════════════════════════════════════════════════════════════════════

    @gl.public.write
    def add_review_note(
        self,
        case_id: int,
        note_type: str,
        note_summary: str,
        visibility: str,
    ) -> int:
        c = self._load_case(case_id)
        sender = str(gl.message.sender_address)
        assert sender == c["owner"], "Only the case owner may add notes"
        assert note_type in VALID_NOTE_TYPES, f"Invalid note_type: {note_type}"
        assert visibility in VALID_NOTE_VISIBILITY, f"Invalid visibility: {visibility}"
        assert 5 <= len(note_summary) <= 2000, "note_summary must be 5–2000 chars"

        self._note_counter = u64(int(self._note_counter) + 1)
        note_id = int(self._note_counter)
        now     = _now()

        note = {
            "note_id":      note_id,
            "case_id":      case_id,
            "author":       sender,
            "note_type":    note_type,
            "note_summary": note_summary,
            "visibility":   visibility,
            "created_at":   now,
        }
        self._notes[str(note_id)] = json.dumps(note)

        existing = json.loads(self._notes_by_case.get(str(case_id), "[]"))
        existing.append(note_id)
        self._notes_by_case[str(case_id)] = json.dumps(existing)

        return note_id

    @gl.public.view
    def get_review_notes(self, case_id: int) -> list:
        c    = self._load_case(case_id)
        is_owner = str(gl.message.sender_address) == c["owner"]
        note_ids = json.loads(self._notes_by_case.get(str(case_id), "[]"))
        result = []
        for nid in note_ids:
            raw = self._notes.get(str(nid), "")
            if raw == "":
                continue
            note = json.loads(raw)
            if note["visibility"] == "public":
                result.append(note)
            elif note["visibility"] in {"shared", "owner_only"} and is_owner:
                result.append(note)
        return result

    # ══════════════════════════════════════════════════════════════════════════
    # GenLayer Judgment
    # ══════════════════════════════════════════════════════════════════════════

    @gl.public.write
    def request_infrastructure_verdict(self, case_id: int) -> None:
        c = self._load_case(case_id)
        assert str(gl.message.sender_address) == c["owner"], \
            "Only the case owner may request a verdict"
        assert c["status"] in {
            "submitted", "under_review", "monitor",
            "schedule_repair", "insufficient_evidence", "specialist_review_required",
        }, "Case must be in a reviewable state"

        c["status"] = "under_review"
        self._cases[str(case_id)] = json.dumps(c)

        # Collect shared/public notes for the prompt
        note_ids = json.loads(self._notes_by_case.get(str(case_id), "[]"))
        shared_notes = []
        for nid in note_ids:
            raw = self._notes.get(str(nid), "")
            if raw != "":
                note = json.loads(raw)
                if note["visibility"] in {"public", "shared"}:
                    shared_notes.append({
                        "type":    note["note_type"],
                        "summary": note["note_summary"],
                    })

        prompt = (
            "You are an infrastructure evidence classification system on the GenLayer network.\n"
            "SCOPE: Bounded triage signals only — not engineering certifications, not emergency dispatch, not regulatory authority.\n\n"
            "MANDATORY DISCLAIMERS:\n"
            "- Do NOT certify infrastructure safety.\n"
            "- Do NOT replace licensed engineers or public authorities.\n"
            "- Do NOT provide emergency dispatch instructions.\n"
            "- Do NOT invent facts not present in the submitted evidence.\n"
            "- Do NOT return unbounded prose; return ONLY the specified JSON.\n\n"
            f"Case Title: {c['title']}\n"
            f"Infrastructure Type: {c['infrastructure_type']}\n"
            f"Issue Category: {c['issue_category']}\n"
            f"Review Focus: {c['review_focus']}\n"
            f"Location Summary: {c['location_summary']}\n"
            f"Reported Condition: {c['reported_condition']}\n"
            f"Claimed Status: {c['claimed_status']}\n"
            f"Chain of Responsibility: {c['chain_of_responsibility']}\n"
            f"Weather / Event Context: {c['weather_or_event_context']}\n"
            f"Safety Concern Summary: {c['safety_concern_summary']}\n"
            f"Public Evidence URLs: {json.dumps(c['public_evidence_urls'])}\n"
            f"Image URLs: {json.dumps(c['image_urls'])}\n"
            f"PDF Report URLs: {json.dumps(c['pdf_report_urls'])}\n"
            f"Public Agency Update URLs: {json.dumps(c['public_agency_urls'])}\n"
            f"Contractor Milestone URLs: {json.dumps(c['contractor_milestone_urls'])}\n"
            f"Shared Review Notes: {json.dumps(shared_notes)}\n\n"
            "TASK: Classify this infrastructure case based solely on the submitted evidence.\n"
            "Evaluate: severity implied by evidence, evidence quality, milestone confidence (if applicable),\n"
            "public update alignment (if applicable), specialist inspection need, and urgency.\n"
            "If evidence is incomplete or contradictory, reflect that in evidence_quality and required_action.\n\n"
            "Return ONLY a JSON object — no markdown, no extra text:\n"
            "{\n"
            '  "case_classification": "monitor|routine_maintenance|schedule_repair|urgent_action|emergency_escalation|milestone_confirmed|milestone_partial|milestone_disputed|no_issue_supported|insufficient_evidence|specialist_review_required",\n'
            '  "risk_tier": "low|medium|high|critical|unknown",\n'
            '  "urgency": "low|moderate|urgent|emergency|unknown",\n'
            '  "evidence_quality": "strong|medium|weak|missing",\n'
            '  "milestone_confidence": "complete|partial|disputed|unverifiable|not_applicable",\n'
            '  "public_update_alignment": "aligned|partially_aligned|contradicted|unclear|not_applicable",\n'
            '  "specialist_inspection_need": "not_needed|recommended|required|emergency_required|unclear",\n'
            '  "required_action": "none|monitor_condition|request_more_evidence|schedule_routine_maintenance|schedule_specialist_inspection|escalate_to_agency|escalate_emergency|verify_contractor_claim|dispute_public_completion_claim|update_public_report|block_completion_status|reopen_milestone_review|provide_location_details",\n'
            '  "confidence": <integer 0-100>,\n'
            '  "short_reason": "<max 300 chars — rationale for classification>"\n'
            "}"
        )

        def leader_fn():
            # Fetch up to 2 public evidence URLs + up to 1 agency URL.
            # Each validator node runs this independently — genuine web consensus.
            fetch_urls = []
            for url in c.get("public_evidence_urls", []):
                if url and url.startswith("http") and len(fetch_urls) < 2:
                    fetch_urls.append(url)
            for url in c.get("public_agency_urls", []):
                if url and url.startswith("http") and len(fetch_urls) < 3:
                    fetch_urls.append(url)

            web_snippets = []
            for url in fetch_urls:
                try:
                    resp = gl.nondet.web.get(url)
                    # Only use successful responses — ensures all validators
                    # produce identical prompts when a URL is unreachable or 404,
                    # which prevents consensus failure from inconsistent fetches.
                    if getattr(resp, "status", 200) != 200:
                        continue
                    text = resp.body.decode("utf-8", errors="replace")[:1500].strip()
                    if text:
                        web_snippets.append(f"[Fetched: {url}]\n{text}")
                except Exception:
                    pass  # silent skip — unreachable URLs must not differ between nodes

            enriched_prompt = prompt
            if web_snippets:
                enriched_prompt += (
                    "\n\nLIVE WEB EVIDENCE (fetched independently by each validator node):\n"
                    + "\n---\n".join(web_snippets)
                    + "\n\nUse this fetched content alongside the submitted evidence to inform your classification."
                )

            raw = gl.nondet.exec_prompt(enriched_prompt)
            parsed = json.loads(_strip_fences(raw))
            for _f in [
                "case_classification", "risk_tier", "urgency", "evidence_quality",
                "milestone_confidence", "public_update_alignment",
                "specialist_inspection_need", "required_action",
            ]:
                if _f in parsed:
                    parsed[_f] = _normalize_ai_str(parsed[_f])
            return parsed

        def validator_fn(leader_result) -> bool:
            if not isinstance(leader_result, gl.vm.Return):
                return False
            leader_data = leader_result.calldata
            if not isinstance(leader_data, dict):
                return False
            try:
                validator_data = leader_fn()
            except Exception:
                return False
            if not isinstance(validator_data, dict):
                return False
            for field in CANONICAL_FIELDS:
                if leader_data.get(field) != validator_data.get(field):
                    return False
            return True

        result = gl.vm.run_nondet_unsafe(leader_fn, validator_fn)

        # ── Validate ──────────────────────────────────────────────────────────
        assert isinstance(result, dict), "Verdict must be a JSON object"
        assert result.get("case_classification") in VALID_CASE_CLASSIFICATIONS, \
            f"Invalid case_classification: {result.get('case_classification')}"
        assert result.get("risk_tier") in VALID_RISK_TIERS, \
            f"Invalid risk_tier: {result.get('risk_tier')}"
        assert result.get("urgency") in VALID_URGENCY, \
            f"Invalid urgency: {result.get('urgency')}"
        assert result.get("evidence_quality") in VALID_EVIDENCE_QUALITY, \
            f"Invalid evidence_quality: {result.get('evidence_quality')}"
        assert result.get("milestone_confidence") in VALID_MILESTONE_CONFIDENCE, \
            f"Invalid milestone_confidence: {result.get('milestone_confidence')}"
        assert result.get("public_update_alignment") in VALID_PUBLIC_UPDATE_ALIGNMENT, \
            f"Invalid public_update_alignment: {result.get('public_update_alignment')}"
        assert result.get("specialist_inspection_need") in VALID_SPECIALIST_INSPECTION_NEED, \
            f"Invalid specialist_inspection_need: {result.get('specialist_inspection_need')}"
        assert result.get("required_action") in VALID_REQUIRED_ACTIONS, \
            f"Invalid required_action: {result.get('required_action')}"
        try:
            confidence = int(float(result.get("confidence", 50)))
        except (ValueError, TypeError):
            confidence = 50
        # Some models return 0-1 scale instead of 0-100
        if 0.0 < confidence <= 1:
            confidence = int(confidence * 100)
        confidence = max(0, min(100, confidence))

        # ── Store verdict ─────────────────────────────────────────────────────
        self._verdict_counter = u64(int(self._verdict_counter) + 1)
        verdict_id = int(self._verdict_counter)
        now        = _now()

        verdict = {
            "verdict_id":               verdict_id,
            "case_id":                  case_id,
            "source":                   "consensus",
            "case_classification":      result["case_classification"],
            "risk_tier":                result["risk_tier"],
            "urgency":                  result["urgency"],
            "evidence_quality":         result["evidence_quality"],
            "milestone_confidence":     result["milestone_confidence"],
            "public_update_alignment":  result["public_update_alignment"],
            "specialist_inspection_need": result["specialist_inspection_need"],
            "required_action":          result["required_action"],
            "confidence":               confidence,
            "short_reason":             str(result.get("short_reason", "")),
            "created_at":               now,
        }
        self._verdicts[str(verdict_id)] = json.dumps(verdict)

        c["status"]           = _CLASSIFICATION_STATUS.get(result["case_classification"], "under_review")
        c["latest_verdict_id"] = verdict_id
        self._cases[str(case_id)] = json.dumps(c)

    @gl.public.write
    def store_infrastructure_verdict(
        self,
        case_id: int,
        case_classification: str,
        risk_tier: str,
        urgency: str,
        evidence_quality: str,
        milestone_confidence: str,
        public_update_alignment: str,
        specialist_inspection_need: str,
        required_action: str,
        confidence: int,
        short_reason: str,
    ) -> int:
        c = self._load_case(case_id)
        assert str(gl.message.sender_address) == c["owner"], \
            "Only the case owner may store a manual verdict"
        assert case_classification in VALID_CASE_CLASSIFICATIONS, "Invalid case_classification"
        assert risk_tier in VALID_RISK_TIERS, "Invalid risk_tier"
        assert urgency in VALID_URGENCY, "Invalid urgency"
        assert evidence_quality in VALID_EVIDENCE_QUALITY, "Invalid evidence_quality"
        assert milestone_confidence in VALID_MILESTONE_CONFIDENCE, "Invalid milestone_confidence"
        assert public_update_alignment in VALID_PUBLIC_UPDATE_ALIGNMENT, "Invalid public_update_alignment"
        assert specialist_inspection_need in VALID_SPECIALIST_INSPECTION_NEED, "Invalid specialist_inspection_need"
        assert required_action in VALID_REQUIRED_ACTIONS, "Invalid required_action"
        assert 0 <= confidence <= 100, "Confidence must be 0–100"

        self._verdict_counter = u64(int(self._verdict_counter) + 1)
        verdict_id = int(self._verdict_counter)

        verdict = {
            "verdict_id":               verdict_id,
            "case_id":                  case_id,
            "source":                   "manual",
            "case_classification":      case_classification,
            "risk_tier":                risk_tier,
            "urgency":                  urgency,
            "evidence_quality":         evidence_quality,
            "milestone_confidence":     milestone_confidence,
            "public_update_alignment":  public_update_alignment,
            "specialist_inspection_need": specialist_inspection_need,
            "required_action":          required_action,
            "confidence":               confidence,
            "short_reason":             short_reason,
            "created_at":               _now(),
        }
        self._verdicts[str(verdict_id)] = json.dumps(verdict)

        # Manual verdicts are stored separately — they do NOT overwrite
        # latest_verdict_id so they cannot masquerade as consensus results.
        c["latest_manual_verdict_id"] = verdict_id
        self._cases[str(case_id)] = json.dumps(c)

        return verdict_id

    # ══════════════════════════════════════════════════════════════════════════
    # Read methods
    # ══════════════════════════════════════════════════════════════════════════

    @gl.public.view
    def get_case(self, case_id: int) -> dict:
        c = self._load_case(case_id)
        if str(gl.message.sender_address) != c["owner"]:
            c.pop("private_evidence_commitment_hash", None)
        return c

    @gl.public.view
    def get_public_cases(self) -> list:
        pub_ids = json.loads(self._public_case_ids)
        result  = []
        for cid in pub_ids:
            raw = self._cases.get(str(cid), "")
            if raw == "":
                continue
            c = json.loads(raw)
            if c.get("visibility_mode") == "public" and c.get("status") not in {"withdrawn", "archived"}:
                result.append(self._sanitize_public(c))
        return result

    @gl.public.view
    def get_cases_by_owner(self, owner: str) -> list:
        caller = str(gl.message.sender_address)
        case_ids = json.loads(self._cases_by_owner.get(owner, "[]"))
        result   = []
        for cid in case_ids:
            raw = self._cases.get(str(cid), "")
            if raw == "":
                continue
            c = json.loads(raw)
            if caller != owner:
                c.pop("private_evidence_commitment_hash", None)
            result.append(c)
        return result

    @gl.public.view
    def get_case_verdict(self, verdict_id: int) -> dict:
        return self._load_verdict(verdict_id)

    @gl.public.view
    def get_wallet_activity(self, owner: str) -> list:
        case_ids = json.loads(self._cases_by_owner.get(owner, "[]"))
        result   = []
        for cid in case_ids:
            raw = self._cases.get(str(cid), "")
            if raw == "":
                continue
            c = json.loads(raw)
            result.append({
                "case_id":           c["case_id"],
                "title":             c["title"],
                "status":            c["status"],
                "submitted_at":      c["submitted_at"],
                "latest_verdict_id": c["latest_verdict_id"],
                "infrastructure_type": c["infrastructure_type"],
                "issue_category":    c["issue_category"],
                "visibility_mode":   c["visibility_mode"],
            })
        return result

    @gl.public.view
    def get_admin_monitor_stats(self) -> dict:
        total        = int(self._case_counter)
        pub_count    = 0
        priv_count   = 0
        pending      = 0
        stuck        = 0
        status_dist  = {}
        risk_dist    = {}
        urgency_dist = {}

        cid = 1
        while cid <= total:
            raw = self._cases.get(str(cid), "")
            if raw != "":
                c = json.loads(raw)
                if c.get("visibility_mode") == "public":
                    pub_count += 1
                else:
                    priv_count += 1
                status = c.get("status", "unknown")
                status_dist[status] = status_dist.get(status, 0) + 1
                if status == "under_review":
                    pending += 1
                    stuck   += 1
                vid = c.get("latest_verdict_id", 0)
                if vid > 0:
                    vraw = self._verdicts.get(str(vid), "")
                    if vraw != "":
                        v   = json.loads(vraw)
                        rt  = v.get("risk_tier", "unknown")
                        urg = v.get("urgency", "unknown")
                        risk_dist[rt]    = risk_dist.get(rt, 0) + 1
                        urgency_dist[urg] = urgency_dist.get(urg, 0) + 1
            cid += 1

        return {
            "total_cases":        total,
            "public_cases":       pub_count,
            "private_cases":      priv_count,
            "pending_verdicts":   pending,
            "stuck_reviews":      stuck,
            "verdict_count":      int(self._verdict_counter),
            "status_distribution": status_dist,
            "risk_distribution":  risk_dist,
            "urgency_distribution": urgency_dist,
        }
