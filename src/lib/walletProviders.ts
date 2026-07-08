import { studionet } from "genlayer-js/chains";

// EIP-1193 provider interface
export interface EIP1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on(event: string, handler: (...args: unknown[]) => void): void;
  removeListener?(event: string, handler: (...args: unknown[]) => void): void;
  isMetaMask?: boolean;
  isRabby?: boolean;
  isCoinbaseWallet?: boolean;
  isBraveWallet?: boolean;
  isPhantom?: boolean;
  providers?: EIP1193Provider[];
}

export interface ProviderInfo {
  rdns: string;
  name: string;
  icon: string;
  provider: EIP1193Provider;
}

// EIP-6963
interface EIP6963Detail {
  info: { rdns: string; name: string; icon: string; uuid: string };
  provider: EIP1193Provider;
}
interface EIP6963Event extends Event {
  detail: EIP6963Detail;
}

function legacyProviderInfo(p: EIP1193Provider): { name: string; rdns: string } {
  if (p.isRabby)         return { name: "Rabby Wallet",    rdns: "io.rabby" };
  if (p.isMetaMask)      return { name: "MetaMask",        rdns: "io.metamask" };
  if (p.isCoinbaseWallet)return { name: "Coinbase Wallet", rdns: "com.coinbase.wallet" };
  if (p.isBraveWallet)   return { name: "Brave Wallet",    rdns: "com.brave.wallet" };
  // Trust Wallet sets isTrust but we widen to unknown check via EIP-6963 rdns
  return                        { name: "Browser Wallet",  rdns: "unknown" };
}

export function detectProviders(): Promise<ProviderInfo[]> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") { resolve([]); return; }

    const found = new Map<string, ProviderInfo>();

    const onAnnounce = (e: Event) => {
      const { info, provider } = (e as EIP6963Event).detail;
      if (!found.has(info.rdns)) {
        found.set(info.rdns, { rdns: info.rdns, name: info.name, icon: info.icon, provider });
      }
    };

    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    // Give wallets 120 ms to respond via EIP-6963
    setTimeout(() => {
      window.removeEventListener("eip6963:announceProvider", onAnnounce);

      // If no EIP-6963 wallets, fall back to legacy window.ethereum
      if (found.size === 0) {
        const eth = (window as unknown as { ethereum?: EIP1193Provider }).ethereum;
        if (eth) {
          const rawList = eth.providers?.length ? eth.providers : [eth];
          for (const p of rawList) {
            const { name, rdns } = legacyProviderInfo(p);
            if (!found.has(rdns)) found.set(rdns, { rdns, name, icon: "", provider: p });
          }
        }
      }

      // Deduplicate by provider object reference — some wallets (e.g. Rabby)
      // announce under multiple rdns identifiers but share the same provider object.
      const seenProviders = new Set<object>();
      const deduped: ProviderInfo[] = [];
      for (const info of found.values()) {
        if (!seenProviders.has(info.provider)) {
          seenProviders.add(info.provider);
          deduped.push(info);
        }
      }

      resolve(deduped);
    }, 120);
  });
}

// ─── Chain helpers ────────────────────────────────────────────────────────────

export const STUDIONET_CHAIN_ID     = studionet.id;
export const STUDIONET_CHAIN_ID_HEX = `0x${studionet.id.toString(16).toUpperCase()}`;

const STUDIONET_PARAMS = {
  chainId: STUDIONET_CHAIN_ID_HEX,
  chainName: studionet.name,
  rpcUrls: [studionet.rpcUrls.default.http[0]],
  nativeCurrency: studionet.nativeCurrency,
  blockExplorerUrls: studionet.blockExplorers ? [studionet.blockExplorers.default.url] : [],
};

export async function ensureStudioNet(provider: EIP1193Provider): Promise<void> {
  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: STUDIONET_CHAIN_ID_HEX }],
    });
  } catch (err: unknown) {
    const code = (err as { code?: number }).code;
    // 4902 = chain not added; -32603 = internal error (some wallets use this instead)
    if (code === 4902 || code === -32603) {
      await provider.request({ method: "wallet_addEthereumChain", params: [STUDIONET_PARAMS] });
    } else {
      throw err;
    }
  }
}
