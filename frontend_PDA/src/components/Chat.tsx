"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import type nacl from "tweetnacl";
import type { Idl, Program } from "@coral-xyz/anchor";
import {
  MAX_PLAINTEXT_BYTES, bytesEqual, decryptMessage, deleteMessage, friendly, registerKey, sendMessage, type Msg,
} from "@/lib/messages";
import { Unscramble } from "./Unscramble";

const short = (s: string) => `${s.slice(0, 4)}…${s.slice(-4)}`;
const enc = new TextEncoder();

type Props = {
  me: PublicKey; kp: nacl.BoxKeyPair; program: Program<Idl>;
  registry: Uint8Array | null | undefined; balance: number | null; messages: Msg[];
  refresh: () => Promise<void>; onLock: () => void; onDisconnect: () => void; onError: (m: string) => void;
};

export default function Chat({ me, kp, program, registry, balance, messages, refresh, onLock, onDisconnect, onError }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<string[]>([]);
  const [addr, setAddr] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const meStr = me.toBase58();

  const plain = useMemo(() => new Map(messages.map((m) => [m.pda, decryptMessage(m, me, kp)])), [messages, me, kp]);

  const threads = useMemo(() => {
    const g = new Map<string, Msg[]>();
    for (const m of messages) {
      const peer = m.sender.equals(me) ? m.recipient.toBase58() : m.sender.toBase58();
      g.set(peer, [...(g.get(peer) ?? []), m]);
    }
    for (const d of drafts) if (!g.has(d)) g.set(d, []);
    const last = (l: Msg[]) => (l.length ? l[l.length - 1].timestamp : Number.MAX_SAFE_INTEGER);
    return [...g.entries()].sort((a, b) => last(b[1]) - last(a[1]));
  }, [messages, drafts, me]);

  const thread = threads.find(([p]) => p === active)?.[1] ?? [];
  const sentCount = messages.filter((m) => m.sender.equals(me)).length;
  const registered = !!registry && bytesEqual(registry, kp.publicKey);
  const needsRegister = registry !== undefined && !registered;
  const bytes = enc.encode(text).length;
  const over = bytes > MAX_PLAINTEXT_BYTES;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [thread.length, active]);

  function start(e: React.FormEvent) {
    e.preventDefault();
    try {
      const s = new PublicKey(addr.trim()).toBase58();
      setDrafts((d) => (d.includes(s) ? d : [...d, s]));
      setActive(s);
      setAddr("");
    } catch {
      onError("That isn't a valid Solana address.");
    }
  }

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    try { await fn(); await refresh(); } catch (e) { onError(friendly(e)); } finally { setBusy(false); }
  }
  const register = () => run(() => registerKey(program, me, kp.publicKey, registry !== null));
  const send = () => {
    if (!active || !text.trim() || over || !registered || busy) return;
    return run(async () => { await sendMessage(program, me, new PublicKey(active), kp, text.trim()); setText(""); });
  };
  const remove = (m: Msg) => {
    if (!confirm("Delete this message? Its account closes and the rent is refunded to you. The original transaction stays visible on-chain.")) return;
    return run(() => deleteMessage(program, me, m));
  };

  return (
    <div className="mx-auto flex h-[100dvh] max-w-6xl flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <span className="font-bold">PDA Chat</span>
        <div className="flex items-center gap-2 text-sm">
          <span className="hidden text-mute sm:inline">{balance === null ? "…" : `${balance.toFixed(3)} SOL`}</span>
          <span className="font-mono text-xs">{short(meStr)}</span>
          <button className="btn-quiet" onClick={onLock}>Lock</button>
          <button className="btn-quiet" onClick={onDisconnect}>Disconnect</button>
        </div>
      </header>

      {needsRegister && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper px-4 py-3 text-sm">
          <span>
            {registry === null
              ? "Your encryption key isn't registered, so nobody can message you yet."
              : "The key registered on-chain doesn't match this device's key."}
          </span>
          <button className="btn" disabled={busy} onClick={register}>
            {registry === null ? "Register key" : "Update registered key"}
          </button>
        </div>
      )}

      <div className="grid min-h-0 flex-1 md:grid-cols-[320px_1fr]">
        <aside className={`${active ? "hidden md:flex" : "flex"} min-h-0 flex-col border-r border-line`}>
          <div className="space-y-1 border-b border-line px-4 py-3 text-sm text-mute">
            <p>Sent {sentCount}, received {messages.length - sentCount}</p>
            {balance === 0 && <p>No Devnet SOL. Get some at faucet.solana.com to send messages.</p>}
          </div>
          <form onSubmit={start} className="flex gap-2 border-b border-line p-3">
            <input className="field" placeholder="Wallet address" aria-label="Wallet address" value={addr} onChange={(e) => setAddr(e.target.value)} />
            <button className="btn-quiet shrink-0" disabled={!addr.trim()}>Start</button>
          </form>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {threads.length === 0 && <li className="p-4 text-sm text-mute">No conversations yet. Paste a wallet address above to start one.</li>}
            {threads.map(([peer, list]) => {
              const lastMsg = list[list.length - 1];
              const preview = lastMsg ? plain.get(lastMsg.pda) ?? "Encrypted" : "No messages yet";
              return (
                <li key={peer}>
                  <button onClick={() => setActive(peer)} aria-current={peer === active}
                    className={`w-full border-b border-line px-4 py-3 text-left hover:bg-paper ${peer === active ? "bg-paper" : ""}`}>
                    <span className="block font-mono text-xs">{short(peer)}</span>
                    <span className="mt-0.5 block truncate text-sm text-mute">{preview}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className={`${active ? "flex" : "hidden md:flex"} min-h-0 flex-col`}>
          {!active ? (
            <p className="m-auto max-w-xs p-6 text-center text-mute">Select a conversation, or paste a wallet address to start one.</p>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <button className="btn-quiet md:hidden" onClick={() => setActive(null)}>Back</button>
                <span className="break-all font-mono text-xs">{active}</span>
              </div>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {thread.length === 0 && (
                  <p className="text-sm text-mute">No messages yet. The recipient needs a registered encryption key to receive yours.</p>
                )}
                {thread.map((m) => (
                  <Bubble key={m.pda} m={m} mine={m.sender.equals(me)} text={plain.get(m.pda) ?? null} onDelete={() => remove(m)} />
                ))}
                <div ref={endRef} />
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-line p-3">
                <textarea className="field resize-none" rows={2} value={text} aria-label="Message" placeholder="Write a message"
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
                <div className="mt-2 flex items-center justify-between">
                  <span className={`text-xs ${over ? "text-danger" : "text-mute"}`}>{bytes}/{MAX_PLAINTEXT_BYTES} bytes</span>
                  <button className="btn" disabled={busy || !text.trim() || over || !registered}>{busy ? "Working…" : "Send"}</button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Bubble({ m, mine, text, onDelete }: { m: Msg; mine: boolean; text: string | null; onDelete: () => void }) {
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-lg px-3.5 py-2.5 ${mine ? "bg-ink text-paper" : "border border-line bg-paper"}`}>
        {text !== null ? (
          <p className="whitespace-pre-wrap break-words text-[15px]"><Unscramble text={text} /></p>
        ) : (
          <>
            <p className="break-all font-mono text-xs opacity-60">{m.ciphertext}</p>
            <p className="mt-1 text-xs">Can't decrypt. This was written with a different key.</p>
          </>
        )}
        <div className="mt-1 flex items-center gap-3 text-xs opacity-70">
          <time>{new Date(m.timestamp * 1000).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</time>
          {mine && <button className="underline" onClick={onDelete}>Delete</button>}
        </div>
      </div>
    </div>
  );
}
