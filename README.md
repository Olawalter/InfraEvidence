# Span — Infrastructure Evidence Protocol

> A decentralized infrastructure reporting and AI classification protocol built on [GenLayer](https://genlayer.com). Citizens, engineers, and civic watchdogs submit evidence of infrastructure issues — potholes, structural failures, flooding, contractor claim disputes — and GenLayer's validator network reaches AI consensus on severity, urgency, and required action.

**Live app:** [span-infra-evidence.vercel.app](https://span-infra-evidence.vercel.app)
**Live contract:** [`0x11cCBAE5C2192c1F59d3d8622cd5a6b803C8900c`](https://explorer-studio.genlayer.com/address/0x11cCBAE5C2192c1F59d3d8622cd5a6b803C8900c) on **StudioNet (Chain ID 61999)**

---

## What Is Span?

Most infrastructure problems go unreported or unclassified for months. When they are reported, the triage is slow, subjective, and opaque. Span changes that by putting the classification on-chain.

You submit a case. You attach evidence — URLs, images, PDF reports, agency updates. You request a verdict. GenLayer's decentralized validator nodes independently run an LLM prompt against your evidence (optionally fetching live web content from the URLs you provide), reach consensus on 8 structured fields, and write the verdict immutably to the chain. No single authority decides; the network decides.

**The result is a tamper-proof, AI-sourced, multi-validator verdict** that anyone can read — covering classification, risk tier, urgency, evidence quality, milestone confidence, agency update alignment, specialist inspection need, and required action.

---

## Live Test Results

End-to-end test run against the deployed contract on StudioNet — Case #1.

**Case submitted:** Severe pothole cluster on Awolowo Road, Ikoyi, Lagos State
**Submission tx:** [`0x0588079f`](https://explorer-studio.genlayer.com/tx/0x0588079f673b85fb93a40231e24cfd3b43742315c420c59bc62e3e77f8dce372)
**Verdict tx:** [`0xc611fc4a`](https://explorer-studio.genlayer.com/tx/0xc611fc4a3b577f567824096beecd3e7e1a1c37fbb76c0d673c7266982a9bf5bc)
**View case:** [span-infra-evidence.vercel.app/cases/1](https://span-infra-evidence.vercel.app/cases/1)

```
source                     : consensus
case_classification        : urgent_action
risk_tier                  : high
urgency                    : urgent
evidence_quality           : medium
milestone_confidence       : not_applicable
public_update_alignment    : unclear
specialist_inspection_need : required
required_action            : escalate_to_agency
confidence                 : 82

Rationale: Reported cluster of 7 deep potholes over a defined stretch,
vehicle damage in 48 hours, and swerving into oncoming traffic indicate
high road hazard. Evidence is limited by lack of photos, so quality is
medium and agency inspection is required.
```

All security controls verified in the same test run:
- Private evidence hash visible to owner, stripped for all other callers ✓
- Verdict carries `source: consensus` — manual verdicts cannot overwrite the consensus result ✓
- Review notes gated by `gl.message.sender_address`, not by caller-supplied string ✓

---

## GenLayer Capabilities Used

| Capability | How Span Uses It |
|---|---|
| `gl.nondet.exec_prompt` | Calls the LLM with a structured infrastructure classification prompt inside the non-deterministic block |
| `gl.vm.run_nondet_unsafe` | Runs the leader/validator consensus pattern — leader produces the verdict, each validator independently re-runs `leader_fn()` and confirms all 8 canonical fields match |
| `gl.nondet.web.get(url)` | Each validator node independently fetches live web evidence from submitted public URLs (HTTP 200 only; failures silently skipped to preserve consensus integrity) |
| `gl.message.sender_address` | Stores the EIP-55 checksummed wallet address as case owner; enforces owner-only write access and gates private data in view methods |
| `@gl.public.write` | All state-mutating methods (submit, verdict, notes, withdraw, archive) |
| `@gl.public.view` | All read methods — access-controlled using `gl.message.sender_address` to strip private fields for non-owners |
| `TreeMap[str, str]` | Primary storage for cases, verdicts, and notes — keyed by string ID |
| `u64` | Auto-incrementing counters for case IDs, verdict IDs, and note IDs |

### Consensus Pattern

`request_infrastructure_verdict` uses `gl.vm.run_nondet_unsafe` with **partial field matching** (Pattern 1):

```python
def validator_fn(leader_result) -> bool:
    validator_data = leader_fn()          # re-runs full LLM prompt independently
    for field in CANONICAL_FIELDS:        # 8 structured fields must agree
        if leader_data.get(field) != validator_data.get(field):
            return False
    return True
```

`short_reason` and `confidence` are excluded from consensus — only the 8 classification fields must agree, making consensus realistic while tolerating natural LLM variance in prose.

### Verdict Provenance

Every verdict carries a `source` field:
- `"consensus"` — produced by `gl.vm.run_nondet_unsafe`, written by `request_infrastructure_verdict`
- `"manual"` — produced by `store_infrastructure_verdict`, stored in `latest_manual_verdict_id`

The two are fully separated. A case owner cannot overwrite `latest_verdict_id` with a manual entry.

### Access Control in View Methods

`get_case`, `get_cases_by_owner`, and `get_review_notes` all use `gl.message.sender_address` to gate access:

```python
@gl.public.view
def get_case(self, case_id: int) -> dict:
    c = self._load_case(case_id)
    if str(gl.message.sender_address) != c["owner"]:
        c.pop("private_evidence_commitment_hash", None)
    return c

@gl.public.view
def get_review_notes(self, case_id: int) -> list:
    c = self._load_case(case_id)
    is_owner = str(gl.message.sender_address) == c["owner"]
    # visibility-gated: public / shared (owner only) / owner_only (owner only)
```

---

## Architecture

```
┌──────────────────────────────────────┐
│           Next.js 14 Frontend        │
│  TypeScript · TailwindCSS            │
│                                      │
│  EIP-6963 wallet detection           │
│  EIP-1193 injected provider          │
│  genlayer-js 1.1.8 client            │
└───────────────┬──────────────────────┘
                │  readContract / writeContract
                ▼
┌──────────────────────────────────────┐
│     GenLayer StudioNet (Chain 61999) │
│     RPC: studio.genlayer.com/api     │
│                                      │
│  SpanProtocol.py (Intelligent Contract)
│  ┌──────────────────────────────────┐│
│  │  submit_case                     ││
│  │  request_infrastructure_verdict  ││  ← triggers AI consensus
│  │    └─ gl.vm.run_nondet_unsafe    ││
│  │         ├─ leader_fn()           ││  ← gl.nondet.exec_prompt
│  │         │    └─ gl.nondet.web.get││  ← live URL fetching per validator
│  │         └─ validator_fn()        ││  ← each validator re-runs leader
│  │  add_review_note                 ││
│  │  withdraw_case / archive_case    ││
│  │  get_* (view — sender-gated)     ││
│  └──────────────────────────────────┘│
└──────────────────────────────────────┘
```

---

## Contract Methods

### Write (state-mutating)

| Method | Access | Description |
|---|---|---|
| `submit_case(...)` | Any wallet | Submit a new infrastructure case. Returns `case_id` |
| `request_infrastructure_verdict(case_id)` | Case owner | Triggers GenLayer AI consensus. Validators independently classify and write a `source: consensus` verdict |
| `store_infrastructure_verdict(case_id, ...)` | Case owner | Store a manual verdict into `latest_manual_verdict_id` — never overwrites the consensus result |
| `add_review_note(case_id, type, summary, visibility)` | Case owner | Add reviewer comment, missing evidence flag, contractor claim, agency update, or operational note |
| `withdraw_case(case_id)` | Case owner | Mark case as withdrawn |
| `archive_case(case_id)` | Case owner | Archive a resolved or closed case |

### Read (view)

| Method | Description |
|---|---|
| `get_case(case_id)` | Case object — `private_evidence_commitment_hash` stripped for non-owners |
| `get_public_cases()` | All active public cases (sanitized fields only) |
| `get_cases_by_owner(owner)` | Owner's cases — private hash stripped if caller ≠ owner |
| `get_case_verdict(verdict_id)` | Full verdict object including `source` field |
| `get_review_notes(case_id)` | Notes filtered by visibility, gated on `gl.message.sender_address` |
| `get_wallet_activity(owner)` | Compact activity feed for a wallet |
| `get_admin_monitor_stats()` | System-wide stats: total cases, status distribution, risk distribution |

### Verdict Fields (8 Canonical)

| Field | Values |
|---|---|
| `case_classification` | `monitor`, `routine_maintenance`, `schedule_repair`, `urgent_action`, `emergency_escalation`, `milestone_confirmed`, `milestone_partial`, `milestone_disputed`, `no_issue_supported`, `insufficient_evidence`, `specialist_review_required` |
| `risk_tier` | `low`, `medium`, `high`, `critical`, `unknown` |
| `urgency` | `low`, `moderate`, `urgent`, `emergency`, `unknown` |
| `evidence_quality` | `strong`, `medium`, `weak`, `missing` |
| `milestone_confidence` | `complete`, `partial`, `disputed`, `unverifiable`, `not_applicable` |
| `public_update_alignment` | `aligned`, `partially_aligned`, `contradicted`, `unclear`, `not_applicable` |
| `specialist_inspection_need` | `not_needed`, `recommended`, `required`, `emergency_required`, `unclear` |
| `required_action` | `none`, `monitor_condition`, `request_more_evidence`, `schedule_routine_maintenance`, `schedule_specialist_inspection`, `escalate_to_agency`, `escalate_emergency`, `verify_contractor_claim`, `dispute_public_completion_claim`, `update_public_report`, `block_completion_status`, `reopen_milestone_review`, `provide_location_details` |
| `confidence` | Integer 0–100 |
| `short_reason` | Max 300-char rationale (excluded from consensus) |

---

## Pages

| Route | Description |
|---|---|
| `/` | Landing — protocol overview and entry points |
| `/explore` | Public case feed — browse all public infrastructure reports |
| `/create` | Submit a new case with full evidence form |
| `/dashboard` | Owner dashboard — your cases, statuses, and verdicts |
| `/activity` | Wallet activity log — compact feed of all your submissions |
| `/cases/[caseId]` | Case detail — evidence, verdict panel, urgency indicators, owner actions |
| `/cases/[caseId]/room` | Case room — review notes, chain of responsibility, private evidence |
| `/admin` | Admin observatory — system-wide stats, risk distribution, urgency breakdown |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | TailwindCSS with custom design system |
| UI Primitives | Radix UI / shadcn-style components |
| Icons | Lucide React |
| Blockchain Client | genlayer-js 1.1.8 |
| Address Utilities | viem (`getAddress` for EIP-55 checksum normalization) |
| Wallet Architecture | EIP-6963 multi-wallet provider detection + EIP-1193 injected provider |
| Chain | GenLayer StudioNet — Chain ID 61999, native token GEN |
| Smart Contract | Python Intelligent Contract (`contract/span.py`) |

---

## Local Setup

### Prerequisites

- Node.js 18+
- A GenLayer-compatible wallet (e.g., MetaMask configured for StudioNet)
- GEN tokens on StudioNet (from the [GenLayer faucet](https://studio.genlayer.com/faucet))

### Installation

```bash
git clone https://github.com/Olawalter/InfraEvidence.git
cd InfraEvidence
npm install
```

### Environment

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS=0x11cCBAE5C2192c1F59d3d8622cd5a6b803C8900c
NEXT_PUBLIC_GENLAYER_RPC_URL=https://studio.genlayer.com/api
NEXT_PUBLIC_GENLAYER_EXPLORER_URL=https://explorer-studio.genlayer.com
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Network Configuration

Add GenLayer StudioNet to your wallet:

| Field | Value |
|---|---|
| Network Name | GenLayer StudioNet |
| RPC URL | `https://studio.genlayer.com/api` |
| Chain ID | `61999` |
| Currency Symbol | `GEN` |
| Block Explorer | `https://explorer-studio.genlayer.com` |

---

## Scripts

### Deploy Contract

```bash
node scripts/deploy.mjs <PRIVATE_KEY>
```

Deploys `contract/span.py` to StudioNet, polls until confirmed, and writes the new address to `.env.local`.

### E2E Test

```bash
node scripts/e2e-test.mjs <PRIVATE_KEY>
```

Runs the full flow against the live contract: submit case → finalize → add review note → request verdict → finalize → read verdict and verify all 8 fields. Prints each step with tx hashes and explorer links.

---

## Design Notes

**Why GenLayer for infrastructure evidence?**

Infrastructure disputes are adversarial. A contractor claims completion; residents say the road is still broken. An agency posts an update; the actual site shows no work done. Centralized reporting systems can be manipulated, ignored, or siloed. Span puts the classification on a shared, verifiable ledger with multi-validator AI consensus — no single party controls the verdict.

**Why web fetching in the validator?**

Each GenLayer validator node independently fetches the submitted evidence URLs (`gl.nondet.web.get`). If the content at those URLs is consistent across nodes (which it will be for real agency reports and contractor portals), the consensus is enriched by live data. Failures are silently skipped — a URL that's down doesn't break consensus, all nodes fall back to the same base prompt and still agree.

**Why partial field matching for consensus?**

Requiring verbatim agreement on AI-generated prose like `short_reason` is too strict — LLMs produce slightly different wording each run. Matching only the 8 structured enum fields achieves genuine consensus on what matters while tolerating natural LLM variance in reasoning prose.

---

## Safety Disclaimer

Span is a **triage signal tool**, not an engineering certification system. Verdicts do not replace licensed structural engineers, emergency services, or regulatory bodies. Do not use Span verdicts to make life-safety decisions without professional verification.

---

## License

MIT
