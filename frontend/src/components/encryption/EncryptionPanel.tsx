"use client";

import type { EncryptionKeyPair } from "@/lib/encryption";

type EncryptionPanelProps = {
  wallet: string | null;
  keyPassphrase: string;
  onPassphraseChange: (value: string) => void;
  encryptionKeys: EncryptionKeyPair | null;
  keyStatus: string;
  keyBusy: boolean;
  registryAddress: string;
  onUnlock: () => void;
  onCreate: () => void;
  onRegister: () => void;
};

export default function EncryptionPanel({
  wallet,
  keyPassphrase,
  onPassphraseChange,
  encryptionKeys,
  keyStatus,
  keyBusy,
  registryAddress,
  onUnlock,
  onCreate,
  onRegister,
}: EncryptionPanelProps) {
  return (
    <div
      id="encryption"
      className="scroll-mt-24 rounded-2xl border border-cyan-400/15 bg-gradient-to-b from-[#101d2a] to-[#0d111d] p-5"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/[0.07] text-lg text-cyan-300">
          ◇
        </div>
        <div>
          <h3 className="font-semibold">Encryption keys</h3>
          <p className="mt-1 text-xs text-slate-500">
            Local key management
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-400">
        Unlock your saved keys or create a new keypair. Keep your passphrase safe.
      </p>

      <label
        htmlFor="key-passphrase"
        className="mt-5 block text-xs font-medium text-slate-300"
      >
        Key-storage passphrase
      </label>
      <input
        id="key-passphrase"
        type="password"
        autoComplete="current-password"
        value={keyPassphrase}
        onChange={(event) => onPassphraseChange(event.target.value)}
        placeholder="At least 12 characters"
        disabled={!wallet || keyBusy}
        className="mt-2 w-full rounded-xl border border-white/10 bg-[#080b14] p-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60 disabled:opacity-40"
      />

      <button
        type="button"
        onClick={onUnlock}
        disabled={!wallet || keyBusy || keyPassphrase.length < 12}
        className="mt-3 w-full rounded-xl border border-cyan-400/25 bg-cyan-400/[0.07] px-4 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/[0.13] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {keyBusy ? "Please wait..." : "Unlock Existing Keys"}
      </button>

      <button
        type="button"
        onClick={onCreate}
        disabled={!wallet || keyBusy || keyPassphrase.length < 12}
        className="mt-2 w-full rounded-xl border border-amber-400/20 bg-amber-400/[0.05] px-4 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/[0.1] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {keyBusy ? "Please wait..." : "Create New Keys"}
      </button>

      {encryptionKeys && (
        <div className="mt-4 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-3">
          <p className="text-xs font-semibold text-emerald-300">
            Keypair loaded in this session
          </p>
          <p className="mt-2 break-all font-mono text-[11px] leading-5 text-slate-400">
            {encryptionKeys.publicKey}
          </p>
          <button
            type="button"
            onClick={onRegister}
            disabled={!wallet || keyBusy}
            className="mt-3 w-full rounded-lg bg-cyan-500 px-3 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-40"
          >
            {keyBusy ? "Waiting..." : "Verify & Register Public Key"}
          </button>
        </div>
      )}

      {registryAddress && (
        <a
          className="mt-3 block break-all text-xs text-cyan-300 underline underline-offset-2"
          href={`https://explorer.solana.com/address/${registryAddress}?cluster=devnet`}
          target="_blank"
          rel="noopener noreferrer"
        >
          View registry PDA ↗
        </a>
      )}

      {keyStatus && (
        <p
          role="status"
          className="mt-4 break-words rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3 text-xs leading-5 text-cyan-200"
        >
          {keyStatus}
        </p>
      )}
    </div>
  );
}
