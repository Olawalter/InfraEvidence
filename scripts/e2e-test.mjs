/**
 * End-to-end test for SpanProtocol on GenLayer StudioNet.
 *
 * Usage:
 *   node scripts/e2e-test.mjs <PRIVATE_KEY>
 *
 * Runs: submit case → finalize → read back → request verdict → finalize → read verdict
 */

import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { privateKeyToAccount } from "viem/accounts";

const CONTRACT = process.env.NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS ?? "0x11cCBAE5C2192c1F59d3d8622cd5a6b803C8900c";
const RPC      = "https://studio.genlayer.com/api";
const EXPLORER = "https://explorer-studio.genlayer.com";

// ── Account ───────────────────────────────────────────────────────────────────

const pkArg = process.argv[2];
if (!pkArg) {
  console.error("Usage: node scripts/e2e-test.mjs <PRIVATE_KEY>");
  process.exit(1);
}
const pk      = pkArg.startsWith("0x") ? pkArg : `0x${pkArg}`;
const account = privateKeyToAccount(pk);
console.log(`\nAccount : ${account.address}`);
console.log(`Contract: ${CONTRACT}`);
console.log(`Explorer: ${EXPLORER}\n`);

// ── Client ────────────────────────────────────────────────────────────────────

const client = createClient({ chain: studionet, account, endpoint: RPC });

// ── Helpers ───────────────────────────────────────────────────────────────────

function convertDecoded(val) {
  if (val instanceof Map) {
    const obj = {};
    for (const [k, v] of val) obj[String(k)] = convertDecoded(v);
    return obj;
  }
  if (Array.isArray(val)) return val.map(convertDecoded);
  if (typeof val === "bigint") return Number(val);
  return val;
}

async function write(functionName, args) {
  const hash = await client.writeContract({ value: 0n, address: CONTRACT, functionName, args });
  return hash;
}

async function read(functionName, args) {
  const raw = await client.readContract({ address: CONTRACT, functionName, args });
  return convertDecoded(raw);
}

async function waitFinalized(hash) {
  console.log(`  Waiting for finalization — ${EXPLORER}/tx/${hash}`);
  return client.waitForTransactionReceipt({ hash, waitUntil: "finalized", retries: 72, interval: 5000 });
}

function sep(label) {
  console.log(`\n${"─".repeat(60)}`);
  console.log(`  ${label}`);
  console.log("─".repeat(60));
}

// ── STEP 1 — Submit Case ──────────────────────────────────────────────────────

sep("STEP 1 — Submit Case");

const submitHash = await write("submit_case", [
  "Severe pothole cluster on Awolowo Road causing vehicle damage and traffic hazard",
  "road",
  "surface_damage",
  "severity_triage",
  "Awolowo Road, Ikoyi, Lagos State, Nigeria — between Kingsway Road junction and Glover Road, approximately 400m stretch",
  "A cluster of 7 deep potholes has developed along the 400m stretch of Awolowo Road between Kingsway Road junction and Glover Road, Ikoyi. The largest pothole measures approximately 1.2 metres across and 25cm deep. The damage worsened significantly after heavy rainfall on July 10, 2026. Three vehicles sustained tyre and rim damage in a 48-hour period. Vehicles are forced to swerve into oncoming traffic to avoid them.",
  "Lagos State Public Works has not issued any public notice or repair schedule for this stretch. No maintenance crew observed in the area since early 2025.",
  "Lagos State Ministry of Works and Infrastructure holds primary responsibility for Awolowo Road. LSPWC handles routine maintenance contracts.",
  ["https://lspwc.lagosstate.gov.ng"],
  [],
  [],
  ["https://mworks.lagosstate.gov.ng"],
  [],
  "Heavy rainfall season active June–September 2026. Recorded 95mm rainfall on July 10, 2026 over Ikoyi area.",
  "Drivers forced into oncoming lane to avoid potholes. Three confirmed vehicle damage incidents in 48 hours. High motorcycle accident risk.",
  "sha256:7b2c4f9a1e0d83650bce47f2918a5c3d6e821047af3bbd9274a80651de7c4218",
  "public",
]);

console.log(`  Tx: ${submitHash}`);
await waitFinalized(submitHash);
console.log("  ✓ Finalized");

// ── STEP 2 — Read Back Case ───────────────────────────────────────────────────

sep("STEP 2 — Read Back Case");

const cases  = await read("get_cases_by_owner", [account.address]);
const myCase = cases[cases.length - 1];
const caseId = myCase.case_id;

console.log(`  Case ID   : ${caseId}`);
console.log(`  Title     : ${myCase.title}`);
console.log(`  Status    : ${myCase.status}`);
console.log(`  Owner     : ${myCase.owner}`);
console.log(`  Visibility: ${myCase.visibility_mode}`);
console.log(`  Private hash visible: ${"private_evidence_commitment_hash" in myCase}`);

// ── STEP 3 — Verify Private Hash Gating ──────────────────────────────────────

sep("STEP 3 — Verify Private Data Access Control");

const caseAsOwner = await read("get_case", [caseId]);
console.log(`  [Owner read]     private_hash present: ${"private_evidence_commitment_hash" in caseAsOwner}`);
console.log(`  Expected: true  ← owner sees their own private hash`);

// ── STEP 4 — Add Review Note ──────────────────────────────────────────────────

sep("STEP 4 — Add Review Note");

const noteHash = await write("add_review_note", [
  caseId,
  "missing_evidence",
  "No photographic documentation of the pothole cluster provided. High-resolution images showing pothole dimensions and depth would significantly strengthen the evidence quality rating.",
  "shared",
]);

console.log(`  Tx: ${noteHash}`);
await waitFinalized(noteHash);
console.log("  ✓ Finalized");

const notes = await read("get_review_notes", [caseId]);
console.log(`  Notes returned: ${notes.length}`);
if (notes[0]) {
  console.log(`  Note type      : ${notes[0].note_type}`);
  console.log(`  Visibility     : ${notes[0].visibility}`);
}

// ── STEP 5 — Request GenLayer Verdict ────────────────────────────────────────

sep("STEP 5 — Request GenLayer Verdict (AI consensus — takes 2–5 min)");

const verdictHash = await write("request_infrastructure_verdict", [caseId]);
console.log(`  Tx: ${verdictHash}`);
console.log("  Waiting for validator consensus...");
await waitFinalized(verdictHash);
console.log("  ✓ Finalized");

// ── STEP 6 — Read Verdict ─────────────────────────────────────────────────────

sep("STEP 6 — Read Verdict");

const updatedCase = await read("get_case", [caseId]);
const verdictId   = updatedCase.latest_verdict_id;
console.log(`  Case status       : ${updatedCase.status}`);
console.log(`  Latest verdict ID : ${verdictId}`);

if (verdictId > 0) {
  const verdict = await read("get_case_verdict", [verdictId]);
  console.log(`\n  source                    : ${verdict.source}`);
  console.log(`  case_classification       : ${verdict.case_classification}`);
  console.log(`  risk_tier                 : ${verdict.risk_tier}`);
  console.log(`  urgency                   : ${verdict.urgency}`);
  console.log(`  evidence_quality          : ${verdict.evidence_quality}`);
  console.log(`  milestone_confidence      : ${verdict.milestone_confidence}`);
  console.log(`  public_update_alignment   : ${verdict.public_update_alignment}`);
  console.log(`  specialist_inspection_need: ${verdict.specialist_inspection_need}`);
  console.log(`  required_action           : ${verdict.required_action}`);
  console.log(`  confidence                : ${verdict.confidence}`);
  console.log(`  short_reason              : ${verdict.short_reason}`);
} else {
  console.log("  ✗ No verdict ID — consensus may have failed");
}

// ── STEP 7 — Admin Stats ──────────────────────────────────────────────────────

sep("STEP 7 — Admin Monitor Stats");

const stats = await read("get_admin_monitor_stats", []);
console.log(`  total_cases     : ${stats.total_cases}`);
console.log(`  public_cases    : ${stats.public_cases}`);
console.log(`  verdict_count   : ${stats.verdict_count}`);
console.log(`  status_dist     : ${JSON.stringify(stats.status_distribution)}`);

// ── Done ──────────────────────────────────────────────────────────────────────

sep("DONE");
console.log(`  Case ${caseId} submitted, verdict requested, notes added.`);
console.log(`  View on app   : https://span-infra-evidence.vercel.app/cases/${caseId}`);
console.log(`  View on chain : ${EXPLORER}/tx/${verdictHash}\n`);
