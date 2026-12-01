"use client";
import { useState } from "react";
import { Unscramble } from "./Unscramble";

const CIPHER = "kQ9v2mXr+L0aTz8hWc1sYb4NfE7uJd3GpV6oHq5iKx2MnR/wZtA9yBe8DlCg1Fs=";
const PLAIN = "Meet at the DAO call, 4pm UTC.";

export default function Landing({ hasPhantom, onConnect }: { hasPhantom: boolean; onConnect: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <main className="mx-auto grid min-h-screen max-w-5xl content-center gap-12 px-6 py-16 md:grid-cols-[1.1fr_1fr] md:items-center">
      <section>
        <h1 className="text-4xl font-bold leading-[1.08] tracking-tight md:text-6xl">
          Write it here. Only they can read it.
        </h1>
        <p className="mt-6 max-w-md text-lg text-mute">
          Messages are encrypted in your browser before they reach Solana. Connect Phantom to set up your key and start a
          conversation.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button className="btn" onClick={onConnect}>
            {hasPhantom ? "Connect Phantom" : "Install Phantom"}
          </button>
          <span className="text-sm text-mute">Devnet only. Experimental and unaudited.</span>
        </div>
      </section>

      <section aria-label="Encryption example" className="rounded-lg border border-l-4 border-line border-l-seal bg-paper p-6">
        <p className="text-sm text-mute">{open ? "What your recipient sees" : "What the chain stores"}</p>
        <p
          className={`mt-2 min-h-[5rem] break-all leading-relaxed ${open ? "text-lg" : "font-mono text-sm"}`}
          aria-live="polite"
        >
          {open ? <Unscramble text={PLAIN} /> : CIPHER}
        </p>
        <button className="btn-quiet mt-4" onClick={() => setOpen((o) => !o)}>
          {open ? "Hide message" : "Decrypt with my key"}
        </button>
      </section>
    </main>
  );
}
