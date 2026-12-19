"use client";

import type { xdr } from "@stellar/stellar-sdk";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { NETWORK } from "../config/network";
import {
  isWalletId,
  STELLAR_WALLETS,
  type StellarWalletId,
  walletAddress,
  walletErrorGuidance,
  walletSign,
} from "../wallets/stellar/sdk";
import { ApiError, apiGet, apiSend } from "./api";
import { type CallResult, invoke } from "./contract";
import type { Me } from "./types";

/**
 * One session = a connected Stellar wallet + a BallersVault API token obtained by signing a
 * SEP-10 challenge with that wallet. Contract calls are always signed by the wallet itself.
 */
interface SessionValue {
  wallets: typeof STELLAR_WALLETS;
  walletId: StellarWalletId | null;
  address: string | null;
  token: string | null;
  me: Me | null;
  busy: string | null;
  error: string | null;
  connect: (id: StellarWalletId) => Promise<void>;
  signIn: () => Promise<void>;
  disconnect: () => void;
  refreshMe: () => Promise<void>;
  call: (method: string, args: xdr.ScVal[]) => Promise<CallResult>;
  clearError: () => void;
}

const Ctx = createContext<SessionValue | null>(null);
const WALLET_KEY = "ballersvault.wallet";
const tokenKey = (address: string) => `ballersvault.token.${address}`;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [walletId, setWalletId] = useState<StellarWalletId | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMe = useCallback(async (t: string) => {
    try {
      setMe(await apiGet<Me>("/me", t));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setToken(null);
        setMe(null);
      }
    }
  }, []);

  // Restore a Freighter connection silently; popup wallets need an explicit click.
  useEffect(() => {
    const saved = localStorage.getItem(WALLET_KEY);
    if (saved !== "freighter") return;
    walletAddress("freighter", false)
      .then((a) => {
        setWalletId("freighter");
        setAddress(a);
        const t = sessionStorage.getItem(tokenKey(a));
        if (t !== null) {
          setToken(t);
          void loadMe(t);
        }
      })
      .catch(() => undefined);
  }, [loadMe]);

  const connect = useCallback(
    async (id: StellarWalletId) => {
      setError(null);
      setBusy("Connecting wallet…");
      try {
        const a = await walletAddress(id, true);
        setWalletId(id);
        setAddress(a);
        localStorage.setItem(WALLET_KEY, id);
        const t = sessionStorage.getItem(tokenKey(a));
        setToken(t);
        setMe(null);
        if (t !== null) await loadMe(t);
      } catch (e) {
        setError(walletErrorGuidance(e).message);
      } finally {
        setBusy(null);
      }
    },
    [loadMe],
  );

  const signIn = useCallback(async () => {
    if (walletId === null || address === null) return;
    setError(null);
    setBusy("Sign the sign-in request in your wallet…");
    try {
      const challenge = await apiGet<{ transaction: string }>(
        `/auth/challenge?account=${encodeURIComponent(address)}`,
      );
      const { signedTxXdr } = await walletSign(walletId, challenge.transaction, address, {
        account: address,
        network: NETWORK.networkPassphrase,
        operation: "sign-in",
      });
      const res = await apiSend<{ token: string }>("POST", "/auth/token", {
        transaction: signedTxXdr,
      });
      sessionStorage.setItem(tokenKey(address), res.token);
      setToken(res.token);
      await loadMe(res.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(null);
    }
  }, [walletId, address, loadMe]);

  const disconnect = useCallback(() => {
    if (address !== null) sessionStorage.removeItem(tokenKey(address));
    localStorage.removeItem(WALLET_KEY);
    setWalletId(null);
    setAddress(null);
    setToken(null);
    setMe(null);
  }, [address]);

  const call = useCallback(
    async (method: string, args: xdr.ScVal[]) => {
      if (walletId === null || address === null) throw new Error("Connect your wallet first.");
      setError(null);
      try {
        return await invoke(
          method,
          args,
          address,
          async (unsigned) =>
            (
              await walletSign(walletId, unsigned, address, {
                account: address,
                network: NETWORK.networkPassphrase,
                operation: "contract-call",
              })
            ).signedTxXdr,
          setBusy,
        );
      } finally {
        setBusy(null);
      }
    },
    [walletId, address],
  );

  const value = useMemo<SessionValue>(
    () => ({
      wallets: STELLAR_WALLETS,
      walletId,
      address,
      token,
      me,
      busy,
      error,
      connect,
      signIn,
      disconnect,
      refreshMe: async () => {
        if (token !== null) await loadMe(token);
      },
      call,
      clearError: () => {
        setError(null);
      },
    }),
    [walletId, address, token, me, busy, error, connect, signIn, disconnect, call, loadMe],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(Ctx);
  if (v === null) throw new Error("useSession must be used inside SessionProvider");
  return v;
}

export { isWalletId };
