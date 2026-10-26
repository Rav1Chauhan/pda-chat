

"use client";
import EncryptionPanel from "@/components/encryption/EncryptionPanel";
import MessageHistory from "@/components/chat/MessageHistory";



import MessageComposer from "@/components/chat/MessageComposer";
import AppHeader from "@/components/layout/AppHeader";
import HeroSection from "@/components/landing/HeroSection";
import { useCallback, useEffect, useState } from "react";
import { AnchorProvider, BN } from "@coral-xyz/anchor";
import { PublicKey, clusterApiUrl, Connection } from "@solana/web3.js";
import { sendMessage, fetchMessages, deleteMessage, type ChatMessage } from "@/lib/messages";
import {
  signEncryptionKeyMessage,
  createAnchorProvider,
} from "@/lib/phantom-wallet";
import {
  generateEncryptionKeyPair,
  decodeEncryptionBytes,
  type EncryptionKeyPair,
} from "@/lib/encryption";
import {
  loadEncryptionKeys,
  saveEncryptionKeys,
} from "@/lib/key-storage";
import {
  createKeyAuthMessage,
  verifyKeyAuthSignature,
} from "@/lib/key-auth";
import {
  fetchEncryptionPublicKey,
  registerEncryptionKey,
  updateEncryptionKey,
} from "@/lib/encryption-registry";

type PhantomProvider = {
  isPhantom?: boolean;
  publicKey?: PublicKey;
  connect: () => Promise<{ publicKey: PublicKey }>;
  disconnect: () => Promise<void>;
  signTransaction: (tx: any) => Promise<any>;
  signAllTransactions: (txs: any[]) => Promise<any[]>;
  on: (event: string, callback: (...args: any[]) => void) => void;
  removeListener?: (event: string, callback: (...args: any[]) => void) => void;
};

declare global {
  interface Window {
    phantom?: { solana?: PhantomProvider };
  }
}

const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

export default function Home() {
  const [wallet, setWallet] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Checking Devnet...");
  const [error, setError] = useState("");
  const [signature, setSignature] = useState("");
  const [installed, setInstalled] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [deletingAddress, setDeletingAddress] = useState<string | null>(null);
  const [keyPassphrase, setKeyPassphrase] = useState("");
  const [encryptionKeys, setEncryptionKeys] = useState<EncryptionKeyPair | null>(null);
  const [keyStatus, setKeyStatus] = useState("");
  const [keyBusy, setKeyBusy] = useState(false);
  const [registryAddress, setRegistryAddress] = useState("");




  async function handleUnlockOrCreateKeys() {
    if (!wallet) {
      setError("Connect Phantom first.");
      return;
    }

    if (keyPassphrase.length < 12) {
      setKeyStatus("Use a passphrase with at least 12 characters.");
      return;
    }

    try {
      setKeyBusy(true);
      setKeyStatus("Checking local encryption-key storage...");
      setError("");

      const stored = await loadEncryptionKeys(wallet, keyPassphrase);

      if (stored) {
        setEncryptionKeys(stored);
        setKeyStatus("Encryption keys unlocked from this browser.");
      } else {
        setKeyStatus(
          "No stored encryption keys found. Use Create New Encryption Keys to generate a new keypair.",
        );
      }
    } catch {
      setKeyStatus(
        "Could not unlock existing keys. If you want to replace them, use Create New Encryption Keys below. Your stored record will not be changed by this action alone.",
      );
    } finally {
      setKeyBusy(false);
    }
  }

  async function handleCreateNewEncryptionKeys() {
    if (!wallet) {
      setError("Connect Phantom first.");
      return;
    }

    if (keyPassphrase.length < 12) {
      setKeyStatus("Use a passphrase with at least 12 characters.");
      return;
    }

    const confirmed = window.confirm(
      "Create a new encryption keypair for this wallet? This will replace the locally stored key record. Old encrypted messages may become undecryptable unless you have the old private key backed up.",
    );

    if (!confirmed) return;

    try {
      setKeyBusy(true);
      setKeyStatus("Creating a new encryption keypair...");
      setError("");

      const generated = await generateEncryptionKeyPair();
      await saveEncryptionKeys(wallet, generated, keyPassphrase);

      setEncryptionKeys(generated);
      setRegistryAddress("");
      setSignature("");
      setKeyStatus(
        "New encryption keys created and saved in this browser. Save your new passphrase securely, then register the new public key on Devnet.",
      );
    } catch (e) {
      setKeyStatus(
        e instanceof Error
          ? e.message
          : "Could not create new encryption keys.",
      );
    } finally {
      setKeyBusy(false);
    }
  }


  async function handleRegisterEncryptionKey() {
    const phantom = window.phantom?.solana;
    if (!wallet || !phantom?.publicKey || !encryptionKeys) {
      setKeyStatus("Connect Phantom and unlock your encryption keys first.");
      return;
    }

    try {
      setKeyBusy(true);
      setKeyStatus("Requesting wallet confirmation...");
      setError("");

      const message = createKeyAuthMessage(wallet, encryptionKeys.publicKey);
      const signature = await signEncryptionKeyMessage(phantom as any, message);
      if (!verifyKeyAuthSignature(wallet, encryptionKeys.publicKey, signature)) {
        throw new Error("Wallet signature verification failed.");
      }

      const provider = createAnchorProvider(phantom as any);
      const publicKeyBytes = await decodeEncryptionBytes(encryptionKeys.publicKey);
      const existing = await fetchEncryptionPublicKey(provider, new PublicKey(wallet));

      const result = existing
        ? await updateEncryptionKey(provider, publicKeyBytes)
        : await registerEncryptionKey(provider, publicKeyBytes);

      setRegistryAddress(result.address);
      setSignature(result.signature);
      setKeyStatus(existing
        ? "Encryption public key updated on Devnet."
        : "Encryption public key registered on Devnet.");
    } catch (e) {
      setKeyStatus(e instanceof Error ? e.message : "Encryption-key registration failed.");
    } finally {
      setKeyBusy(false);
    }
  }

  const connectWallet = useCallback(async () => {
    const phantom = window.phantom?.solana;

    if (!phantom?.isPhantom) {
      window.open("https://phantom.app/", "_blank", "noopener,noreferrer");
      setError("Phantom wallet not detected. Install or unlock Phantom, then retry.");
      return;
    }

    try {
      setBusy(true);
      setError("");
      const result = await phantom.connect();
      setWallet(result.publicKey.toBase58());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wallet connection failed.");
    } finally {
      setBusy(false);
    }
  }, []);

  const disconnectWallet = useCallback(async () => {
    try {
      await window.phantom?.solana?.disconnect();
      setWallet(null);
      setSignature("");
      setError("");
    } catch {
      setError("Could not disconnect Phantom.");
    }
  }, []);

  useEffect(() => {
    const phantom = window.phantom?.solana;
    setInstalled(Boolean(phantom?.isPhantom));

    if (phantom?.publicKey) setWallet(phantom.publicKey.toBase58());

    const handleConnect = (...args: any[]) => {
      const key = args[0] as PublicKey | undefined;
      if (key?.toBase58) setWallet(key.toBase58());
    };
    const handleDisconnect = () => setWallet(null);

    phantom?.on("connect", handleConnect);
    phantom?.on("disconnect", handleDisconnect);

    let active = true;
    connection.getVersion()
      .then((v) => {
        if (active) setStatus(`Devnet connected · Solana ${v["solana-core"]}`);
      })
      .catch(() => {
        if (active) setStatus("Devnet connection unavailable");
      });

    return () => {
      active = false;
      phantom?.removeListener?.("connect", handleConnect);
      phantom?.removeListener?.("disconnect", handleDisconnect);
    };
  }, []);

  async function handleSendMessage() {
    const phantom = window.phantom?.solana;
    if (!phantom || !wallet) {
      setError("Connect Phantom first.");
      return;
    }

    const trimmed = message.trim();
    if (!trimmed) {
      setError("Please enter a message.");
      return;
    }

    if (new TextEncoder().encode(trimmed).length > 280) {
      setError("Message must be 280 bytes or less.");
      return;
    }

    try {
      setBusy(true);
      setError("");
      setSignature("");
      setStatus("Waiting for Phantom signature...");

      const provider = createAnchorProvider(phantom as any);
      const messageId = new BN(Date.now());

      const result = await sendMessage(provider, messageId, trimmed);

      setSignature(result.signature);
      setMessage("");
      setStatus("Message successfully stored on Devnet!");
      await loadMessages();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transaction failed.");
      setStatus("Transaction failed");
    } finally {
      setBusy(false);
    }
  }

  const loadMessages = useCallback(async () => {
    const phantom = window.phantom?.solana;

    if (!phantom?.publicKey) {
      setMessages([]);
      return;
    }

    try {
      setHistoryBusy(true);
      setHistoryError("");
      const provider = createAnchorProvider(phantom as any);
      const result = await fetchMessages(provider);
      setMessages(result);
    } catch (e) {
      setHistoryError(
        e instanceof Error ? e.message : "Could not load message history."
      );
    } finally {
      setHistoryBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!wallet) {
      setMessages([]);
      return;
    }

    void loadMessages();

    // Listen for on-chain changes to this Solana program.
    const subscriptionId = connection.onProgramAccountChange(
      new PublicKey("HGVJnqBu9BEaer3dfT2X3h4h3fG3VhoTMWzBamTUUTdS"),
      () => {
        void loadMessages();
      },
      "confirmed"
    );

    return () => {
      void connection.removeProgramAccountChangeListener(subscriptionId);
    };
  }, [wallet, loadMessages]);

  async function handleDeleteMessage(address: string) {
    const phantom = window.phantom?.solana;

    if (!phantom || !wallet) {
      setError("Connect Phantom first.");
      return;
    }

    const confirmed = window.confirm(
      "Delete this message? The transaction will close its PDA account and refund its rent to your wallet."
    );

    if (!confirmed) return;

    try {
      setDeletingAddress(address);
      setError("");
      setHistoryError("");
      setStatus("Waiting for deletion approval in Phantom...");

      const provider = createAnchorProvider(phantom as any);
      const result = await deleteMessage(provider, address);

      setStatus("Message deleted successfully. Rent refunded to your wallet.");
      setSignature(result.signature);
      await loadMessages();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Message deletion failed.");
      setStatus("Message deletion failed");
    } finally {
      setDeletingAddress(null);
    }
  }

  const shortAddress = wallet
    ? `${wallet.slice(0, 4)}...${wallet.slice(-4)}`
    : "";

  const byteLength = new TextEncoder().encode(message).length;


  return (
    <main className="min-h-screen bg-[#080b14] text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-white/[0.07] bg-[#0b0f1a] p-6 lg:flex lg:flex-col">
          <a href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xl font-black shadow-lg shadow-violet-900/30">
              P
            </div>
            <div>
              <h1 className="font-bold tracking-wide">PDA Chat</h1>
              <p className="text-xs text-slate-500">Decentralized messaging</p>
            </div>
          </a>

          <button
            onClick={() => {
              document.getElementById("message")?.focus();
            }}
            className="mt-10 flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold shadow-lg shadow-violet-900/20 transition hover:bg-violet-500"
          >
            <span className="text-lg">+</span> New message
          </button>

          <p className="mb-3 mt-9 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>

          <a href="#chat" className="flex items-center gap-3 rounded-xl bg-violet-500/10 px-4 py-3 text-sm font-medium text-violet-300">
            <span>◈</span> Messages
          </a>
          <a href="#encryption" className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
            <span>◇</span> Encryption keys
          </a>
          <a
            href="https://explorer.solana.com/address/HGVJnqBu9BEaer3dfT2X3h4h3fG3VhoTMWzBamTUUTdS?cluster=devnet"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <span>↗</span> Solana Explorer
          </a>

          <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Network status
            </div>
            <p className="mt-2 text-sm font-semibold">Solana Devnet</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">{status}</p>
            <a
              href="https://faucet.solana.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-xs text-violet-300 hover:text-violet-200"
            >
              Get devnet SOL ↗
            </a>
          </div>
        </aside>

        {/* Main workspace */}
        <div className="min-w-0 flex-1">
          <AppHeader
            wallet={wallet}
            shortAddress={shortAddress}
            busy={busy}
            onConnect={() => void connectWallet()}
            onDisconnect={() => void disconnectWallet()}
          />

          <div className="grid items-start gap-6 p-5 sm:p-8 xl:grid-cols-[minmax(0,1fr)_320px]">
            <section id="chat" className="min-w-0">
              <HeroSection status={status} installed={installed} />

              {/* Message composer */}
              <MessageComposer
                message={message}
                setMessage={setMessage}
                wallet={wallet}
                shortAddress={shortAddress}
                busy={busy}
                byteLength={byteLength}
                error={error}
                signature={signature}
                onSend={() => void handleSendMessage()}
              />

              {/* Message history */}

              <MessageHistory
                wallet={wallet}
                messages={messages}
                historyBusy={historyBusy}
                historyError={historyError}
                deletingAddress={deletingAddress}
                onRefresh={() => void loadMessages()}
                onDelete={(address) => void handleDeleteMessage(address)}
              />
            </section>

            {/* Right-side panels */}
            <aside className="space-y-5">
              <div className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Wallet overview</h3>
                  <span className={`h-2 w-2 rounded-full ${wallet ? "bg-emerald-400" : "bg-slate-600"}`} />
                </div>
                <p className="mt-4 text-xs text-slate-500">CONNECTED WALLET</p>
                <p className="mt-1 break-all text-sm font-medium">{wallet || "No wallet connected"}</p>
                <div className="mt-4 border-t border-white/[0.07] pt-4">
                  <p className="text-xs text-slate-500">NETWORK</p>
                  <p className="mt-1 text-sm">Solana Devnet</p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">{installed ? "Phantom extension detected" : "Phantom extension not detected"}</p>
                </div>
              </div>

              <EncryptionPanel
                wallet={wallet}
                keyPassphrase={keyPassphrase}
                onPassphraseChange={setKeyPassphrase}
                encryptionKeys={encryptionKeys}
                keyStatus={keyStatus}
                keyBusy={keyBusy}
                registryAddress={registryAddress}
                onUnlock={() => void handleUnlockOrCreateKeys()}
                onCreate={() => void handleCreateNewEncryptionKeys()}
                onRegister={() => void handleRegisterEncryptionKey()}
              />

              <div className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5">
                <h3 className="font-semibold">Program details</h3>
                <p className="mt-3 text-xs text-slate-500">PROGRAM ID</p>
                <p className="mt-1 break-all font-mono text-[11px] leading-5 text-slate-400">HGVJnqBu9BEaer3dfT2X3h4h3fG3VhoTMWzBamTUUTdS</p>
                <a className="mt-3 inline-block text-xs text-violet-300 hover:text-violet-200" href="https://explorer.solana.com/address/HGVJnqBu9BEaer3dfT2X3h4h3fG3VhoTMWzBamTUUTdS?cluster=devnet" target="_blank" rel="noopener noreferrer">Inspect on Explorer ↗</a>
              </div>
            </aside>
          </div>

          <footer className="border-t border-white/[0.07] px-5 py-6 text-center text-xs text-slate-600 sm:px-8">
            PDA Chat · Solana Devnet · Built for wallet-controlled messaging
          </footer>
        </div>
      </div>
    </main>
  );
}
