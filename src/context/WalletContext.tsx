"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { getAddress } from "viem";
import { getClient, resetClient } from "@/lib/genlayer";
import {
  detectProviders,
  ensureStudioNet,
  STUDIONET_CHAIN_ID,
  type EIP1193Provider,
  type ProviderInfo,
} from "@/lib/walletProviders";

interface WalletContextValue {
  address: string | null;
  chainId: number | null;
  connected: boolean;
  connecting: boolean;
  wrongNetwork: boolean;
  client: ReturnType<typeof getClient> | null;
  availableWallets: ProviderInfo[];
  showModal: boolean;
  openModal: () => void;
  closeModal: () => void;
  connect: (info: ProviderInfo) => Promise<void>;
  disconnect: () => void;
  switchNetwork: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue>({
  address: null, chainId: null, connected: false, connecting: false,
  wrongNetwork: false, client: null, availableWallets: [], showModal: false,
  openModal: () => {}, closeModal: () => {},
  connect: async () => {}, disconnect: () => {}, switchNetwork: async () => {},
});

const STORAGE_KEY = "span_wallet_rdns";

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress]             = useState<string | null>(null);
  const [chainId, setChainId]             = useState<number | null>(null);
  const [client, setClient]               = useState<ReturnType<typeof getClient> | null>(null);
  const [connecting, setConnecting]       = useState(false);
  const [availableWallets, setAvailable]  = useState<ProviderInfo[]>([]);
  const [showModal, setShowModal]         = useState(false);

  // Stable refs — avoid stale closures in event listeners
  const providerRef     = useRef<EIP1193Provider | null>(null);
  const providerInfoRef = useRef<ProviderInfo | null>(null);
  const cleanupRef      = useRef<(() => void) | null>(null);

  const connected    = !!address;
  const wrongNetwork = connected && chainId !== STUDIONET_CHAIN_ID;

  // ── Core disconnect ────────────────────────────────────────────────────────

  const disconnect = useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current  = null;
    providerRef.current = null;
    providerInfoRef.current = null;
    resetClient();
    setAddress(null);
    setChainId(null);
    setClient(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  // ── Core connect ───────────────────────────────────────────────────────────

  const connect = useCallback(async (info: ProviderInfo) => {
    setConnecting(true);
    setShowModal(false);
    try {
      const { provider } = info;

      // 1. Request accounts (triggers wallet popup)
      const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
      if (!accounts?.length) throw new Error("No accounts returned");

      // 2. Switch / add StudioNet
      await ensureStudioNet(provider);

      // 3. Read current chain
      const chainHex = (await provider.request({ method: "eth_chainId" })) as string;
      const currentChainId = parseInt(chainHex, 16);

      const addr = getAddress(accounts[0]);

      // 4. Pass provider directly to genlayer-js — avoids touching window.ethereum
      const glClient = getClient(addr, provider);

      // 5. Event handlers — captured as named functions so removeListener works
      const onAccounts = (raw: unknown) => {
        const accs = raw as string[];
        if (!accs?.length) { disconnect(); return; }
        const next = getAddress(accs[0]);
        setAddress(next);
        setClient(getClient(next, provider));
      };
      const onChain = (raw: unknown) => setChainId(parseInt(raw as string, 16));
      const onDisc  = ()           => disconnect();

      provider.on("accountsChanged", onAccounts);
      provider.on("chainChanged",    onChain);
      provider.on("disconnect",      onDisc);

      cleanupRef.current = () => {
        provider.removeListener?.("accountsChanged", onAccounts);
        provider.removeListener?.("chainChanged",    onChain);
        provider.removeListener?.("disconnect",      onDisc);
      };

      providerRef.current     = provider;
      providerInfoRef.current = info;

      // 6. Persist wallet choice
      localStorage.setItem(STORAGE_KEY, info.rdns);

      setAddress(addr);
      setChainId(currentChainId);
      setClient(glClient);
    } catch (err: unknown) {
      const code = (err as { code?: number }).code;
      if (code !== 4001) console.error("Wallet connect error:", err); // 4001 = user rejected
    } finally {
      setConnecting(false);
    }
  }, [disconnect]);

  // ── Open modal / auto-connect if single wallet ─────────────────────────────

  const openModal = useCallback(async () => {
    const wallets = await detectProviders();
    setAvailable(wallets);
    if (wallets.length === 1) {
      await connect(wallets[0]);
    } else {
      setShowModal(true); // show modal (0 = no wallet msg, 2+ = picker)
    }
  }, [connect]);

  const closeModal = useCallback(() => setShowModal(false), []);

  // ── Switch to StudioNet from within the app ────────────────────────────────

  const switchNetwork = useCallback(async () => {
    const provider = providerRef.current;
    if (!provider) return;
    try {
      await ensureStudioNet(provider);
    } catch (err) {
      console.error("Network switch error:", err);
    }
  }, []);

  // ── Auto-reconnect on page load ────────────────────────────────────────────

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    detectProviders().then(async (wallets) => {
      const info = wallets.find((w) => w.rdns === saved);
      if (!info) { localStorage.removeItem(STORAGE_KEY); return; }

      try {
        // eth_accounts (no popup) — returns accounts if already authorised
        const accounts = (await info.provider.request({ method: "eth_accounts" })) as string[];
        if (!accounts?.length) return;

        const chainHex = (await info.provider.request({ method: "eth_chainId" })) as string;
        const currentChainId = parseInt(chainHex, 16);
        const addr = getAddress(accounts[0]);

        const glClient = getClient(addr, info.provider);

        const onAccounts = (raw: unknown) => {
          const accs = raw as string[];
          if (!accs?.length) { disconnect(); return; }
          const next = getAddress(accs[0]);
          setAddress(next);
          setClient(getClient(next, info.provider));
        };
        const onChain = (raw: unknown) => setChainId(parseInt(raw as string, 16));
        const onDisc  = ()           => disconnect();

        info.provider.on("accountsChanged", onAccounts);
        info.provider.on("chainChanged",    onChain);
        info.provider.on("disconnect",      onDisc);

        cleanupRef.current = () => {
          info.provider.removeListener?.("accountsChanged", onAccounts);
          info.provider.removeListener?.("chainChanged",    onChain);
          info.provider.removeListener?.("disconnect",      onDisc);
        };

        providerRef.current     = info.provider;
        providerInfoRef.current = info;

        setAddress(addr);
        setChainId(currentChainId);
        setClient(glClient);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <WalletContext.Provider value={{
      address, chainId, connected, connecting, wrongNetwork, client,
      availableWallets, showModal, openModal, closeModal,
      connect, disconnect, switchNetwork,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}
