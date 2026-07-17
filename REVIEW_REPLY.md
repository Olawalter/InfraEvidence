# Appeal — Span Infrastructure Evidence Protocol

> Submitted in response to: *"What held this back is that a case owner can publish a manual verdict as the latest result without provenance, while contract reads expose supposedly private data and trust a caller-supplied identity. Separate manual records from consensus results and enforce access from the transaction sender before resubmitting."*

All three issues raised have been fully resolved, verified on-chain, and committed to this repository. Point-by-point response below.

---

## 1. Manual Verdict Published as Latest Result Without Provenance

**Issue:** `store_infrastructure_verdict` previously wrote to `latest_verdict_id`, making owner-submitted verdicts indistinguishable from network consensus results.

**Fix:** The method now writes exclusively to a new `latest_manual_verdict_id` field on the case object. Every verdict is stamped with a `source` field at write time:

- `"consensus"` — produced by `gl.vm.run_nondet_unsafe` inside `request_infrastructure_verdict`
- `"manual"` — produced by `store_infrastructure_verdict`

`latest_verdict_id` is now updated **only** by `request_infrastructure_verdict`. An owner cannot overwrite the consensus result with a self-authored entry.

```python
# request_infrastructure_verdict — consensus path
verdict = {
    "verdict_id":   verdict_id,
    "case_id":      case_id,
    "source":       "consensus",   # ← provenance stamped at write time
    ...
}
c["latest_verdict_id"] = verdict_id   # only consensus updates this

# store_infrastructure_verdict — manual path
verdict = {
    "verdict_id":   verdict_id,
    "case_id":      case_id,
    "source":       "manual",      # ← clearly separated
    ...
}
c["latest_manual_verdict_id"] = verdict_id  # separate field, never touches latest_verdict_id
```

---

## 2. Contract Reads Exposing Private Data

**Issue:** `get_case` and `get_cases_by_owner` returned `private_evidence_commitment_hash` to any caller regardless of identity.

**Fix:** Both methods now use `gl.message.sender_address` to check ownership at read time. The private field is stripped from the response for any caller who is not the case owner.

```python
@gl.public.view
def get_case(self, case_id: int) -> dict:
    c = self._load_case(case_id)
    if str(gl.message.sender_address) != c["owner"]:
        c.pop("private_evidence_commitment_hash", None)
    return c

@gl.public.view
def get_cases_by_owner(self, owner: str) -> list:
    caller = str(gl.message.sender_address)
    case_ids = json.loads(self._cases_by_owner.get(owner, "[]"))
    result = []
    for cid in case_ids:
        raw = self._cases.get(str(cid), "")
        if raw == "":
            continue
        c = json.loads(raw)
        if caller != owner:
            c.pop("private_evidence_commitment_hash", None)
        result.append(c)
    return result
```

Access is enforced from the transaction sender — no parameter is trusted from the caller for identity.

---

## 3. Caller-Supplied Identity in `get_review_notes`

**Issue:** `get_review_notes(case_id, requester: str)` accepted a wallet address string from the caller and used it to gate visibility of private notes. Any caller could pass any address and read notes they should not have access to.

**Fix:** The `requester` parameter has been removed entirely. Visibility is now gated exclusively on `gl.message.sender_address`:

```python
@gl.public.view
def get_review_notes(self, case_id: int) -> list:
    c = self._load_case(case_id)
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
```

No caller-supplied identity. Access is derived entirely from the transaction sender.

---

## On-Chain Verification

All three fixes were verified in a live end-to-end test run against the deployed contract on StudioNet.

**Contract:** `0x11cCBAE5C2192c1F59d3d8622cd5a6b803C8900c`
**Network:** GenLayer StudioNet — Chain ID 61999

| Step | Tx Hash | Status |
|---|---|---|
| Case #1 submitted | [`0x0588079f`](https://explorer-studio.genlayer.com/tx/0x0588079f673b85fb93a40231e24cfd3b43742315c420c59bc62e3e77f8dce372) | Finalized |
| Review note added | [`0x2a4cb46c`](https://explorer-studio.genlayer.com/tx/0x2a4cb46cecf0df60be5ea50350ad17a02612f8857d45d7b7f5cbe8effde59aa9) | Finalized |
| GenLayer verdict | [`0xc611fc4a`](https://explorer-studio.genlayer.com/tx/0xc611fc4a3b577f567824096beecd3e7e1a1c37fbb76c0d673c7266982a9bf5bc) | Finalized |

**Verdict returned by the network (Case #1):**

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

**Security controls confirmed in the test run:**
- `private_evidence_commitment_hash` visible to owner, absent for all other callers ✓
- Verdict carries `source: consensus` — manual path writes to separate field ✓
- `get_review_notes` returns notes gated on sender address, not on caller-supplied string ✓

---

## Links

| Resource | URL |
|---|---|
| Live app | [span-infra-evidence.vercel.app](https://span-infra-evidence.vercel.app) |
| Live case #1 | [span-infra-evidence.vercel.app/cases/1](https://span-infra-evidence.vercel.app/cases/1) |
| Contract explorer | [explorer-studio.genlayer.com/address/0x11cC…](https://explorer-studio.genlayer.com/address/0x11cCBAE5C2192c1F59d3d8622cd5a6b803C8900c) |
| Repository | [github.com/Olawalter/InfraEvidence](https://github.com/Olawalter/InfraEvidence) |
| Contract source | [contract/span.py](https://github.com/Olawalter/InfraEvidence/blob/main/contract/span.py) |
| Fix commit | [`68d89af`](https://github.com/Olawalter/InfraEvidence/commit/68d89af) |
