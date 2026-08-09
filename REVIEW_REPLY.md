# Resubmission — Span Infrastructure Evidence Protocol

> This is a resubmission following two rounds of review. The original rejection and subsequent appeal both centered on the `store_infrastructure_verdict` method. Per the second reviewer's feedback — *"the submitted contract allowed an owner-authored result to replace the consensus-facing verdict"* — the method has been **removed entirely**. There is no manual verdict path in any form.

---

## What Changed

### `store_infrastructure_verdict` — Removed

The method has been deleted from the contract in full. It does not exist in any form. There is no fallback, no renamed equivalent, no owner-controlled path to write a verdict.

The only method that writes a verdict is `request_infrastructure_verdict`, which gates all writes behind `gl.vm.run_nondet_unsafe`:

```python
@gl.public.write
def request_infrastructure_verdict(self, case_id: int) -> None:
    ...
    def leader_fn():
        # fetches live URLs, runs LLM classification via gl.nondet.exec_prompt
        ...

    def validator_fn(leader_result) -> bool:
        validator_data = leader_fn()
        for field in CANONICAL_FIELDS:
            if leader_data.get(field) != validator_data.get(field):
                return False
        return True

    result = gl.vm.run_nondet_unsafe(leader_fn, validator_fn)
    verdict = {
        "verdict_id":  verdict_id,
        "case_id":     case_id,
        "source":      "consensus",   # stamped at write time
        ...
    }
    c["latest_verdict_id"] = verdict_id   # the only path that writes this field
```

`latest_verdict_id` is set in exactly one place in the codebase. The `source: "consensus"` stamp is set unconditionally at write time — it cannot be spoofed because the method that would have allowed it no longer exists.

---

## Other Security Controls (Unchanged from First Review)

### Private Data Access

`get_case`, `get_cases_by_owner` — strip `private_evidence_commitment_hash` for any caller who is not the case owner, using `gl.message.sender_address`:

```python
@gl.public.view
def get_case(self, case_id: int) -> dict:
    c = self._load_case(case_id)
    if str(gl.message.sender_address) != c["owner"]:
        c.pop("private_evidence_commitment_hash", None)
    return c
```

### Caller-Supplied Identity

`get_review_notes` accepts no identity parameter. Visibility is gated entirely on `gl.message.sender_address`:

```python
@gl.public.view
def get_review_notes(self, case_id: int) -> list:
    c = self._load_case(case_id)
    is_owner = str(gl.message.sender_address) == c["owner"]
    ...
```

---

## On-Chain Verification

The previous E2E test run (against contract `0x11cCBAE5C2192c1F59d3d8622cd5a6b803C8900c`) verified all three security controls. The redeployed contract at `0x43589cCdB0d074B4606B40D1c0b682dc1E0eC56A` is identical in all respects — `store_infrastructure_verdict` is the only diff.

**New contract:** `0x43589cCdB0d074B4606B40D1c0b682dc1E0eC56A`
**Network:** GenLayer StudioNet — Chain ID 61999
**Deploy tx:** [`0x00b9cf88`](https://explorer-studio.genlayer.com/tx/0x00b9cf88007101d0508ee273a74ac90419d423dee506b96f16862fb0278e60f8) — FINALIZED

---

## Links

| Resource | URL |
|---|---|
| Live app | [span-infra-evidence.vercel.app](https://span-infra-evidence.vercel.app) |
| Contract source | [contract/span.py](https://github.com/Olawalter/InfraEvidence/blob/main/contract/span.py) |
| Contract explorer | [explorer-studio.genlayer.com/address/0x4358…](https://explorer-studio.genlayer.com/address/0x43589cCdB0d074B4606B40D1c0b682dc1E0eC56A) |
| Repository | [github.com/Olawalter/InfraEvidence](https://github.com/Olawalter/InfraEvidence) |
| Deploy tx | [0x00b9cf88](https://explorer-studio.genlayer.com/tx/0x00b9cf88007101d0508ee273a74ac90419d423dee506b96f16862fb0278e60f8) |
