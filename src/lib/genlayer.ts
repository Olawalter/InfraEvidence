import { createClient, createAccount } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import {
  TransactionStatus,
  ExecutionResult,
  type TransactionHash,
  type Address,
} from "genlayer-js/types";
import { getAddress } from "viem";

// Minimal EIP-1193 provider shape — matches viem's EthereumProvider and our EIP1193Provider
type InjectedProvider = { request(...args: unknown[]): Promise<unknown> };

export { TransactionStatus, ExecutionResult };

function getContractAddress(): Address {
  return (process.env.NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS ?? "") as Address;
}

const EXPLORER_URL =
  process.env.NEXT_PUBLIC_GENLAYER_EXPLORER_URL ??
  studionet.blockExplorers?.default.url ??
  "https://explorer-studio.genlayer.com";

// ─── Client factory ───────────────────────────────────────────────────────────
// Pass the selected injected wallet's provider directly via config.provider so
// genlayer-js routes eth_sendTransaction/eth_sign through it without touching
// window.ethereum at all — avoids the "Cannot redefine property: ethereum" error
// that arises when a wallet extension marks window.ethereum as non-configurable.

let _client: ReturnType<typeof createClient> | null = null;

export function getClient(address?: string, provider?: InjectedProvider) {
  if (address !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    _client = createClient({ chain: studionet, account: address as Address, provider: provider as any });
  } else if (_client === null) {
    _client = createClient({ chain: studionet, account: createAccount() });
  }
  return _client!;
}

export function resetClient() {
  _client = null;
}

export function explorerTxUrl(hash: string) {
  return `${EXPLORER_URL}/tx/${hash}`;
}

export function explorerContractUrl() {
  return `${EXPLORER_URL}/address/${getContractAddress()}`;
}

// ─── Transaction polling ──────────────────────────────────────────────────────
// ACCEPTED  = consensus reached (~30s) — use for write confirmation UX
// FINALIZED = fully settled on-chain — use when reads must immediately reflect the write
// waitUntil is the preferred 1.1.x API; status is deprecated

export async function waitForAccepted(client: ReturnType<typeof createClient>, hash: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (client as any).waitForTransactionReceipt({
    hash: hash as unknown as TransactionHash,
    waitUntil: "accepted",
    retries: 60,
    interval: 5000,
  });
}

export async function waitForFinalized(client: ReturnType<typeof createClient>, hash: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (client as any).waitForTransactionReceipt({
    hash: hash as unknown as TransactionHash,
    waitUntil: "finalized",
    retries: 60,
    interval: 5000,
  });
}

export async function getTransaction(client: ReturnType<typeof createClient>, hash: string) {
  return client.getTransaction({ hash: hash as unknown as TransactionHash });
}

export async function getTransactionQueuePosition(
  client: ReturnType<typeof createClient>,
  hash: string,
): Promise<number> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (client as any).getTransactionQueuePosition({
    hash: hash as unknown as TransactionHash,
  });
}

// Studio-only — cancel a pending transaction before consensus
export async function cancelTransaction(
  client: ReturnType<typeof createClient>,
  hash: string,
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (client as any).cancelTransaction({ hash: hash as unknown as TransactionHash });
}

export async function debugTraceTransaction(
  client: ReturnType<typeof createClient>,
  hash: string,
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (client as any).debugTraceTransaction({ hash: hash as unknown as TransactionHash });
}

export async function getContractSchema(client: ReturnType<typeof createClient>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (client as any).getContractSchema({ address: getContractAddress() });
}

export async function getTriggeredTransactionIds(
  client: ReturnType<typeof createClient>,
  hash: string,
): Promise<string[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (client as any).getTriggeredTransactionIds({ hash: hash as unknown as TransactionHash });
}

// ─── Internal write helper ────────────────────────────────────────────────────
// GEN token payment: genlayer-js encodes the call, sends a legacy EVM tx to
// the consensus main contract on chain 61999 (StudioNet), estimates gas via
// eth_estimateGas, fetches the GEN gas price via eth_gasPrice, and lets the
// injected wallet sign and pay gas in GEN — the native token of StudioNet.
// value: 0n means no GEN is transferred to the target contract (non-payable).

async function writeContract(
  client: ReturnType<typeof createClient>,
  functionName: string,
  args: unknown[],
): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hash = await (client as any).writeContract({
    value: 0n,
    address: getContractAddress(),
    functionName,
    args,
  });

  return hash as string;
}

// ─── Decoder ─────────────────────────────────────────────────────────────────
// genlayer-js decodes Python dicts as JS Map objects and ints as BigInt.
// Convert to plain objects with number values for compatibility with our types.

function convertDecoded(val: unknown): unknown {
  if (val instanceof Map) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of val) {
      obj[String(k)] = convertDecoded(v);
    }
    return obj;
  }
  if (Array.isArray(val)) return val.map(convertDecoded);
  if (typeof val === "bigint") return Number(val);
  return val;
}

async function readContract(client: ReturnType<typeof createClient>, functionName: string, args: unknown[]) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await (client as any).readContract({
    address: getContractAddress(),
    functionName,
    args,
  });
  return convertDecoded(raw);
}

// ─── Read calls ───────────────────────────────────────────────────────────────

export async function getPublicCases(client: ReturnType<typeof createClient>) {
  return readContract(client, "get_public_cases", []);
}

export async function getCase(client: ReturnType<typeof createClient>, caseId: number) {
  return readContract(client, "get_case", [caseId]);
}

export async function getCasesByOwner(client: ReturnType<typeof createClient>, owner: string) {
  return readContract(client, "get_cases_by_owner", [getAddress(owner)]);
}

export async function getCaseVerdict(client: ReturnType<typeof createClient>, verdictId: number) {
  return readContract(client, "get_case_verdict", [verdictId]);
}

export async function getReviewNotes(
  client: ReturnType<typeof createClient>,
  caseId: number,
) {
  return readContract(client, "get_review_notes", [caseId]);
}

export async function getWalletActivity(client: ReturnType<typeof createClient>, owner: string) {
  return readContract(client, "get_wallet_activity", [getAddress(owner)]);
}

export async function getAdminMonitorStats(client: ReturnType<typeof createClient>) {
  return readContract(client, "get_admin_monitor_stats", []);
}

// ─── Write calls ──────────────────────────────────────────────────────────────
// Each write returns the tx hash. Use waitForAccepted/waitForFinalized to poll.
// GEN gas is paid automatically by the injected wallet (see writeContract above).

export async function submitCase(
  client: ReturnType<typeof createClient>,
  args: {
    title: string;
    infrastructure_type: string;
    issue_category: string;
    review_focus: string;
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
    visibility_mode: string;
  },
) {
  return writeContract(client, "submit_case", [
    args.title,
    args.infrastructure_type,
    args.issue_category,
    args.review_focus,
    args.location_summary,
    args.reported_condition,
    args.claimed_status,
    args.chain_of_responsibility,
    args.public_evidence_urls,
    args.image_urls,
    args.pdf_report_urls,
    args.public_agency_urls,
    args.contractor_milestone_urls,
    args.weather_or_event_context,
    args.safety_concern_summary,
    args.private_evidence_commitment_hash,
    args.visibility_mode,
  ]);
}

export async function withdrawCase(
  client: ReturnType<typeof createClient>,
  caseId: number,
) {
  return writeContract(client, "withdraw_case", [caseId]);
}

export async function archiveCase(
  client: ReturnType<typeof createClient>,
  caseId: number,
) {
  return writeContract(client, "archive_case", [caseId]);
}

export async function addReviewNote(
  client: ReturnType<typeof createClient>,
  caseId: number,
  noteType: string,
  noteSummary: string,
  visibility: string,
) {
  return writeContract(client, "add_review_note", [caseId, noteType, noteSummary, visibility]);
}

export async function requestInfrastructureVerdict(
  client: ReturnType<typeof createClient>,
  caseId: number,
) {
  return writeContract(client, "request_infrastructure_verdict", [caseId]);
}
