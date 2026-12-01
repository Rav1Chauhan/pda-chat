"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { PublicKey } from "@solana/web3.js";
import type nacl from "tweetnacl";
import { connection, getProgram } from "@/lib/solana";
import { getPhantom, toAnchorWallet, type PhantomProvider } from "@/lib/phantom";
import { fetchMessages, fetchRegistryKey, friendly, type Msg } from "@/lib/messages";
import Landing from "./Landing";
import KeyGate from "./KeyGate";
import Chat from "./Chat";

export default function App() {
  const [phantom, setPhantom] = useState<PhantomProvider | null>(null);
  const [me, setMe] = useState<PublicKey | null>(null);
  const [kp, setKp] = useState<nacl.BoxKeyPair | null>(null);
  const [registry, setRegistry] = useState<Uint8Array | null | undefined>(undefined);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const p = getPhantom();
    setPhantom(p);
    if (!p) return;
    p.connect({ onlyIfTrusted: true }).then((r) => setMe(r.publicKey)).catch(() => {});
    const onDisconnect = () => { setMe(null); setKp(null); };
    const onAccount = (pk: PublicKey | null) => { setKp(null); setMessages([]); setMe(pk); };
    p.on("disconnect", onDisconnect);
    p.on("accountChanged", onAccount);
    return () => { p.off?.("disconnect", onDisconnect); p.off?.("accountChanged", onAccount); };
  }, []);

  const program = useMemo(() => (phantom && me ? getProgram(toAnchorWallet(phantom, me)) : null), [phantom, me]);

  const refresh = useCallback(async () => {
    if (!program || !me) return;
    try {
      const [m, r, b] = await Promise.all([fetchMessages(program, me), fetchRegistryKey(program, me), connection.getBalance(me)]);
      setMessages(m); setRegistry(r); setBalance(b / 1e9);
    } catch (e) {
      setError(friendly(e));
    }
  }, [program, me]);

  useEffect(() => {
    if (!me) return;
    setRegistry(undefined);
    refresh();
    const t = setInterval(refresh, 15000);
    return () => clearInterval(t);
  }, [me, refresh]);

  async function connect() {
    if (!phantom) return void window.open("https://phantom.app/", "_blank");
    try { setMe((await phantom.connect()).publicKey); } catch (e) { setError(friendly(e)); }
  }
  async function disconnect() {
    await phantom?.disconnect().catch(() => {});
    setMe(null); setKp(null); setMessages([]);
  }

  return (
    <>
      {!me ? (
        <Landing hasPhantom={!!phantom} onConnect={connect} />
      ) : !kp ? (
        <KeyGate wallet={me} onReady={setKp} onDisconnect={disconnect} />
      ) : (
        <Chat me={me} kp={kp} program={program!} registry={registry} balance={balance} messages={messages}
          refresh={refresh} onLock={() => setKp(null)} onDisconnect={disconnect} onError={setError} />
      )}
      {error && (
        <div role="alert" className="fixed bottom-4 left-1/2 flex max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-md bg-ink px-4 py-3 text-sm text-paper shadow-lg">
          <span>{error}</span>
          <button className="underline" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
    </>
  );
}
