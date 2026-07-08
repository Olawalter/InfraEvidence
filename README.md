# Span — Infrastructure Evidence Protocol

> A decentralized infrastructure reporting and AI classification protocol built on [GenLayer](https://genlayer.com). Citizens, engineers, and civic watchdogs submit evidence of infrastructure issues — potholes, structural failures, flooding, contractor claim disputes — and GenLayer's validator network reaches AI consensus on severity, urgency, and required action.

Live contract: [`0x09CCBF0302507F546D5A490ad0cBC49c20316173`](https://explorer-studio.genlayer.com/address/0x09CCBF0302507F546D5A490ad0cBC49c20316173) on **StudioNet (Chain ID 61999)**

---

## What Is Span?

Most infrastructure problems go unreported or unclassified for months. When they are reported, the triage is slow, subjective, and opaque. Span changes that by putting the classification on-chain.

You submit a case. You attach evidence — URLs, images, PDF reports, agency updates. You request a verdict. GenLayer's decentralized validator nodes independently run an LLM prompt against your evidence (optionally fetching live web content from the URLs you provide), reach consensus on 8 structured fields, and write the verdict immutably to the chain. No single authority decides; the network decides.

**The result is a tamper-proof, AI-sourced, multi-validator verdict** that anyone can read — covering classification, risk tier, urgency, evidence quality, milestone confidence, agency update alignment, specialist inspection need, and required action.

---

## GenLayer Capabilities Used

This project exercises a broad set of GenLayer Intelligent Contract primitives:

| Capability | How Span Uses It |
|---|---|
| `gl.nondet.exec_prompt` | Calls the LLM with a structured infrastructure classification prompt inside the non-deterministic block |
| `gl.vm.run_nondet_unsafe` | Runs the leader/validator consensus pattern — leader produces the verdict, each validator independently re-runs `leader_fn()` and confirms all 8 canonical fields match |
| `gl.nondet.web.get(url)` | Each validator node independently fetches live web evidence from submitted public URLs (HTTP 200 only; failures silently skipped to preserve consensus integrity) |
| `gl.message.sender_address` | Stores the EIP-55 checksummed wallet address as case owner; enforces owner-only write access on verdict requests, notes, withdraw, and archive |
| `@gl.public.write` | All state-mutating methods (submit, verdict, notes, withdraw, archive) |
| `@gl.public.view` | All read methods (get_case, get_public_cases, get_cases_by_owner, get_wallet_activity, etc.) |
| `TreeMap[str, str]` | Primary storage for cases, verdicts, and notes — keyed by string ID |
| `u64` | Auto-incrementing counters for case IDs, verdict IDs, and note IDs |

### Consensus Pattern Detail

`request_infrastructure_verdict` uses `gl.vm.run_nondet_unsafe` with a **partial field matching** strategy (Pattern 1):

```python
def validator_fn(leader_result) -> bool:
    validator_data = leader_fn()          # re-runs full LLM prompt independently
    for field in CANONICAL_FIELDS:        # 8 structured fields must agree
        if leader_data.get(field) != validator_data.get(field):
            return False
    return True
```

The `short_reason` and `confidence` fields are excluded from consensus — only the 8 classification fields must agree, making consensus realistic while preserving interpretive diversity in prose.

---

## Architecture

```
┌──────────────────────────────────────┐
│           Next.js 14 Frontend        │
│  TypeScript · TailwindCSS · shadcn   │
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
│  │         │    └─ gl.nondet.web.get││  ← live URL fetching
│  │         └─ validator_fn()        ││  ← each validator re-runs leader
│  │  add_review_note                 ││
│  │  withdraw_case / archive_case    ││
│  │  get_* (view methods)            ││
│  └──────────────────────────────────┘│
└──────────────────────────────────────┘
```

---

## Contract Methods

### Write (state-mutating)

| Method | Access | Description |
|---|---|---|
| `submit_case(...)` | Any wallet | Submit a new infrastructure case with title, type, evidence URLs, location, etc. Returns `case_id` |
| `request_infrastructure_verdict(case_id)` | Case owner | Triggers GenLayer AI consensus. Validators independently classify the case and write a verdict |
| `store_infrastructure_verdict(case_id, ...)` | Case owner | Manually store a pre-formed verdict (for testing or override scenarios) |
| `add_review_note(case_id, type, summary, visibility)` | Case owner | Add reviewer comment, missing evidence flag, contractor claim, agency update, or operational note |
| `withdraw_case(case_id)` | Case owner | Mark case as withdrawn |
| `archive_case(case_id)` | Case owner | Archive a resolved or closed case |

### Read (view)

| Method | Description |
|---|---|
| `get_case(case_id)` | Full case object by ID |
| `get_public_cases()` | All active public cases (sanitized — no private fields) |
| `get_cases_by_owner(owner)` | All cases owned by a wallet address |
| `get_case_verdict(verdict_id)` | Full verdict object by ID |
| `get_review_notes(case_id, requester)` | Notes visible to the requester (visibility-gated) |
| `get_wallet_activity(owner)` | Compact activity feed for a wallet |
| `get_admin_monitor_stats()` | System-wide stats: total cases, status distribution, risk distribution |

### Verdict Fields (8 Canonical)

Every finalized verdict carries:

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
| `short_reason` | Max 300-char rationale (not part of consensus — prose only) |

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
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | TailwindCSS with custom design system (control-room UI aesthetic) |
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
- GEN tokens on StudioNet (available from the GenLayer faucet)

### Installation

```bash
git clone https://github.com/Olawalter/InfraEvidence.git
cd InfraEvidence
npm install
```

### Environment

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS=0x09CCBF0302507F546D5A490ad0cBC49c20316173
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

## Deploying the Contract

The contract source lives at `contract/span.py`. To redeploy:

1. Open [GenLayer Studio](https://studio.genlayer.com)
2. Paste the contents of `contract/span.py`
3. Deploy and copy the new address
4. Update `NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS` in `.env.local`

---

## Usage Walkthrough

### Submit a Case

1. Connect your wallet (click **Connect Wallet** in the nav)
2. Navigate to `/create`
3. Fill in: title, infrastructure type, issue category, review focus, location, reported condition, public evidence URLs (optional), visibility mode
4. Submit — your wallet signs the transaction and pays GEN gas
5. Case appears in `/dashboard` and `/activity`

### Request a Verdict

1. Open a case you own from `/dashboard`
2. Click **Request GenLayer Verdict**
3. The transaction triggers `request_infrastructure_verdict` on-chain
4. GenLayer validators (5 by default) independently:
   - Fetch live web content from your evidence URLs (HTTP 200 only)
   - Run the classification prompt with `gl.nondet.exec_prompt`
   - Compare all 8 canonical fields for consensus
5. Once finalized (typically 1–3 minutes on StudioNet), the verdict panel populates with the 8 fields, confidence score, and rationale

### Read a Verdict (no wallet needed)

Any case page is publicly readable. Connect is required only for writes.

---

## Design Notes

**Why GenLayer for infrastructure evidence?**

Infrastructure disputes are adversarial. A contractor claims completion; residents say the road is still broken. An agency posts an update; the actual site shows no work done. Centralized reporting systems can be manipulated, ignored, or siloed. Span puts the classification on a shared, verifiable ledger with multi-validator AI consensus — no single party controls the verdict.

**Why web fetching in the validator?**

Each GenLayer validator node independently fetches the submitted evidence URLs (`gl.nondet.web.get`). If the content at those URLs is consistent across nodes (which it will be for real agency reports and contractor portals), the consensus is enriched by live data. Failures are silently skipped — a URL that's down doesn't break consensus, it just means all nodes fall back to the same base prompt and still agree.

**Why partial field matching for consensus?**

Requiring verbatim agreement on AI-generated prose like `short_reason` is too strict — LLMs produce slightly different wording each run even with the same prompt. Matching only the 8 structured enum fields achieves genuine consensus on what matters (classification outcome) while tolerating natural LLM variance in reasoning prose.

---

## Safety Disclaimer

Span is a **triage signal tool**, not an engineering certification system. Verdicts do not replace licensed structural engineers, emergency services, or regulatory bodies. Do not use Span verdicts to make life-safety decisions without professional verification.

---

## License

MIT
