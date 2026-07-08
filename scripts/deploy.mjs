/**
 * Deploy contract/span.py to GenLayer StudioNet and print the contract address.
 *
 * Usage:
 *   node scripts/deploy.mjs [PRIVATE_KEY]
 *
 * If no private key is given, one is generated and printed — fund the shown
 * address with test GEN from https://studio.genlayer.com/faucet first.
 *
 * After a successful deploy the script writes the new address to .env.local
 * and prints it so you can verify.
 */

import { readFileSync, writeFileSync, existsSync } from "fs";
import { createClient, createAccount } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { getContractAddress, createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const RPC = "https://studio.genlayer.com/api";
const ENV_FILE = new URL("../.env.local", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");

// ── Account setup ─────────────────────────────────────────────────────────────

let account;
const pkArg = process.argv[2];

if (pkArg) {
  const pk = pkArg.startsWith("0x") ? pkArg : `0x${pkArg}`;
  account = privateKeyToAccount(pk);
  console.log(`Using provided account: ${account.address}`);
} else {
  account = createAccount();
  console.log(`\nGenerated fresh deployer account:`);
  console.log(`  Address:     ${account.address}`);
  console.log(`  Private key: ${account.privateKey ?? "(use genlayer-js createAccount)"}`);
  console.log(`\n⚠  Fund this address with test GEN before continuing.`);
  console.log(`   Faucet: https://studio.genlayer.com/faucet`);
  console.log(`\nThen re-run: node scripts/deploy.mjs <PRIVATE_KEY>\n`);
  process.exit(0);
}

// ── Pre-compute contract address ──────────────────────────────────────────────

const viemPublic = createPublicClient({ chain: { ...studionet, id: studionet.id }, transport: http(RPC) });

const nonceHex = await viemPublic.request({
  method: "eth_getTransactionCount",
  params: [account.address, "pending"],
});
const nonce = BigInt(nonceHex);

const contractAddress = getContractAddress({ from: account.address, nonce });
console.log(`\nPredicted contract address: ${contractAddress}`);
console.log(`Deployer nonce before tx:   ${nonce}\n`);

// ── Deploy ────────────────────────────────────────────────────────────────────

const code = readFileSync(new URL("../contract/span.py", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1"), "utf8");

const client = createClient({ chain: studionet, account, endpoint: RPC });

console.log("Deploying contract/span.py …");
let txHash;
try {
  txHash = await client.deployContract({ code, args: [], kwargs: {} });
} catch (err) {
  console.error("Deploy failed:", err.message ?? err);
  process.exit(1);
}

console.log(`Transaction submitted: ${txHash}`);
console.log("Waiting for confirmation (this may take ~30–60 s) …");

// Poll until gen_getContractCode returns something (Studio doesn't emit events)
const MAX_ATTEMPTS = 40;
let deployed = false;
for (let i = 0; i < MAX_ATTEMPTS; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  try {
    const result = await viemPublic.request({
      method: "gen_getContractCode",
      params: [contractAddress],
    });
    if (result && result !== "0x" && result !== "") {
      deployed = true;
      break;
    }
  } catch {
    // not yet
  }
  process.stdout.write(".");
}
console.log();

if (!deployed) {
  console.warn("⚠  Could not confirm deployment within timeout.");
  console.warn(`   TX hash: ${txHash}`);
  console.warn(`   Predicted address: ${contractAddress}`);
  console.warn("   Check the explorer and update .env.local manually if needed.");
  process.exit(1);
}

console.log(`\n✓ Contract deployed at: ${contractAddress}`);

// ── Update .env.local ─────────────────────────────────────────────────────────

let env = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";

if (env.includes("NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS=")) {
  env = env.replace(
    /NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS=.*/,
    `NEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS=${contractAddress}`,
  );
} else {
  env += `\nNEXT_PUBLIC_GENLAYER_CONTRACT_ADDRESS=${contractAddress}\n`;
}

writeFileSync(ENV_FILE, env);
console.log(`✓ .env.local updated with new address.`);
console.log(`\nRestart the dev server for the change to take effect.\n`);
