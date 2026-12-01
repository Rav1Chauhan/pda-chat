import type { PublicKey, Transaction, VersionedTransaction } from "@solana/web3.js";

type Tx = Transaction | VersionedTransaction;

export interface PhantomProvider {
  isPhantom?: boolean;
  connect(opts?: { onlyIfTrusted?: boolean }): Promise<{ publicKey: PublicKey }>;
  disconnect(): Promise<void>;
  signTransaction<T extends Tx>(tx: T): Promise<T>;
  signAllTransactions<T extends Tx>(txs: T[]): Promise<T[]>;
  on(event: string, cb: (...args: any[]) => void): void;
  off?(event: string, cb: (...args: any[]) => void): void;
}

export function getPhantom(): PhantomProvider | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  const p = w.phantom?.solana ?? w.solana;
  return p?.isPhantom ? (p as PhantomProvider) : null;
}

/** Adapts Phantom to the wallet shape Anchor's provider expects. */
export function toAnchorWallet(p: PhantomProvider, publicKey: PublicKey) {
  return {
    publicKey,
    signTransaction: p.signTransaction.bind(p),
    signAllTransactions: p.signAllTransactions.bind(p),
  };
}
