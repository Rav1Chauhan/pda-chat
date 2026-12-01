"use client";
import { useState } from "react";
import type { PublicKey } from "@solana/web3.js";
import type nacl from "tweetnacl";
import { createKey, forgetKey, hasStoredKey, toB64, unlockKey } from "@/lib/keys";

type Props = { wallet: PublicKey; onReady: (kp: nacl.BoxKeyPair) => void; onDisconnect: () => void };

export default function KeyGate({ wallet, onReady, onDisconnect }: Props) {
  const w = wallet.toBase58();
  const [stored, setStored] = useState(() => hasStoredKey(w));
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [created, setCreated] = useState<nacl.BoxKeyPair | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!stored && pass.length < 8) return setErr("Use at least 8 characters.");
    if (!stored && pass !== pass2) return setErr("The passphrases don't match.");
    setBusy(true);
    try {
      if (stored) onReady(await unlockKey(w, pass));
      else setCreated(await createKey(w, pass));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    const backup = toB64(created.secretKey);
    return (
      <Shell>
        <h1 className="text-2xl font-bold">Back up your key</h1>
        <p className="mt-2 text-mute">
          If you clear this browser's data you'll lose access to your messages. Save this somewhere private. Anyone who has
          it can read your messages.
        </p>
        <p className="mt-4 break-all rounded-md border border-line bg-paper p-3 font-mono text-xs">{backup}</p>
        <div className="mt-4 flex gap-3">
          <button
            className="btn-quiet"
            onClick={() => navigator.clipboard.writeText(backup).then(() => setCopied(true))}
          >
            {copied ? "Copied" : "Copy backup"}
          </button>
          <button className="btn" onClick={() => onReady(created)}>
            I've saved it, continue
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="text-2xl font-bold">{stored ? "Unlock your key" : "Create your encryption key"}</h1>
      <p className="mt-2 text-mute">
        {stored
          ? "Your key is stored in this browser, protected by your passphrase."
          : "Choose a passphrase to protect the key on this device. It can't be recovered if you forget it."}
      </p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <input className="field" type="password" autoComplete="off" placeholder="Passphrase" aria-label="Passphrase" value={pass} onChange={(e) => setPass(e.target.value)} />
        {!stored && (
          <input className="field" type="password" autoComplete="off" placeholder="Repeat passphrase" aria-label="Repeat passphrase" value={pass2} onChange={(e) => setPass2(e.target.value)} />
        )}
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <div className="flex items-center gap-3">
          <button className="btn" disabled={busy || !pass}>
            {busy ? "Working…" : stored ? "Unlock" : "Create key"}
          </button>
          <button type="button" className="btn-quiet" onClick={onDisconnect}>
            Disconnect
          </button>
        </div>
      </form>
      {stored && (
        <button
          className="mt-6 text-sm text-mute underline"
          onClick={() => {
            if (confirm("Forget the key on this device? Messages encrypted with it can't be read unless you restore a backup.")) {
              forgetKey(w);
              setStored(false);
              setPass("");
            }
          }}
        >
          Forgot your passphrase? Create a new key
        </button>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <div className="rounded-lg border border-line bg-paper p-6">{children}</div>
    </main>
  );
}
