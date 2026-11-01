

"use client";
import EncryptionPanel from "@/components/encryption/EncryptionPanel";
import MessageHistory from "@/components/chat/MessageHistory";
import MessageComposer from "@/components/chat/MessageComposer";
import AppHeader from "@/components/layout/AppHeader";
import HeroSection from "@/components/landing/HeroSection";
import { useCallback, useEffect, useState } from "react";
import { AnchorProvider, BN } from "@coral-xyz/anchor";
import {
  PublicKey,
  clusterApiUrl,
  Connection,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import ConversationList from "@/components/chat/ConversationList";
import ChatWindow from "@/components/chat/ChatWindow";
import { getConversations } from "@/lib/conversations";
import Link from "next/link";

import {
  sendEncryptedMessage,
  fetchEncryptedMessages,
  deleteEncryptedMessage,
  type ChatMessage,
} from "@/lib/messages";
import {
  signEncryptionKeyMessage,
  createAnchorProvider,
} from "@/lib/phantom-wallet";
import {
  generateEncryptionKeyPair,
  encryptMessage,
  decryptMessage,
  decodeEncryptionBytes,
  encodeEncryptionBytes,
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
  const [recipient, setRecipient] = useState("");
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
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [solBalance, setSolBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);

  useEffect(() => {
    if (!wallet) {
      setSolBalance(null);
      setBalanceLoading(false);
      return;
    }

    // Capture the non-null wallet address.
    const walletAddress = wallet;
    let cancelled = false;

    async function fetchBalance() {
      try {
        setBalanceLoading(true);

        const lamports = await connection.getBalance(
          new PublicKey(walletAddress),
          "confirmed"
        );

        if (!cancelled) {
          setSolBalance(lamports / LAMPORTS_PER_SOL);
        }
      } catch (error) {
        console.error("Failed to fetch SOL balance:", error);

        if (!cancelled) {
          setSolBalance(null);
        }
      } finally {
        if (!cancelled) {
          setBalanceLoading(false);
        }
      }
    }

    void fetchBalance();

    return () => {
      cancelled = true;
    };
  }, [wallet]);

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

    if (!encryptionKeys) {
      setError("Unlock your encryption keys first.");
      return;
    }

    const trimmed = message.trim();
    const recipientAddress = recipient.trim();

    if (!trimmed) {
      setError("Please enter a message.");
      return;
    }

    if (!recipientAddress) {
      setError("Please enter the recipient's wallet address.");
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
      setStatus("Validating recipient wallet...");

      // 1. Validate wallet addresses.
      const senderPublicKey = new PublicKey(wallet);
      const recipientPublicKey = new PublicKey(recipientAddress);

      if (senderPublicKey.equals(recipientPublicKey)) {
        throw new Error("You cannot send a message to yourself.");
      }

      const provider = createAnchorProvider(phantom as any);

      // 2. Verify that your encryption public key is registered.
      setStatus("Checking your encryption key...");

      const senderRegisteredKey = await fetchEncryptionPublicKey(
        provider,
        senderPublicKey
      );

      if (!senderRegisteredKey) {
        throw new Error(
          "Your encryption key is not registered. Register it first."
        );
      }

      const localSenderKey = await decodeEncryptionBytes(
        encryptionKeys.publicKey
      );

      if (
        senderRegisteredKey.some(
          (byte, index) => byte !== localSenderKey[index]
        )
      ) {
        throw new Error(
          "Your local encryption key does not match your registered key."
        );
      }

      // 3. Fetch recipient's registered encryption public key.
      setStatus("Fetching recipient encryption key...");

      const recipientEncryptionKey = await fetchEncryptionPublicKey(
        provider,
        recipientPublicKey
      );

      if (!recipientEncryptionKey) {
        throw new Error(
          "Recipient has not registered an encryption key yet."
        );
      }

      // 4. Encrypt the message locally.
      setStatus("Encrypting message locally...");

      const recipientEncryptionKeyBase64 =
        await encodeEncryptionBytes(recipientEncryptionKey);

      const encrypted = await encryptMessage(
        trimmed,
        encryptionKeys,
        recipientEncryptionKeyBase64
      );

      // 5. Convert encryption data into bytes for the Solana instruction.
      const senderKeyBytes = await decodeEncryptionBytes(
        encrypted.senderPublicKey
      );

      const recipientKeyBytes = await decodeEncryptionBytes(
        encrypted.recipientPublicKey
      );

      const nonceBytes = await decodeEncryptionBytes(encrypted.nonce);

      // 6. Submit encrypted data to Solana.
      setStatus("Waiting for Phantom transaction approval...");

      const messageId = new BN(Date.now());

      const result = await sendEncryptedMessage(
        provider,
        messageId,
        recipientPublicKey,
        senderKeyBytes,
        recipientKeyBytes,
        nonceBytes,
        encrypted.ciphertext
      );

      setSignature(result.signature);
      setMessage("");
      setStatus("Encrypted message successfully stored on Devnet!");

      await loadMessages();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Encrypted message transaction failed."
      );
      setStatus("Transaction failed");
    } finally {
      setBusy(false);
    }
  }

  const loadMessages = useCallback(async () => {
    const phantom = window.phantom?.solana;

    if (!phantom?.publicKey || !wallet) {
      setMessages([]);
      return;
    }

    if (!encryptionKeys) {
      setMessages([]);
      setHistoryError("Unlock your encryption keys to view private messages.");
      return;
    }

    try {
      setHistoryBusy(true);
      setHistoryError("");

      const provider = createAnchorProvider(phantom as any);

      // 1. Fetch encrypted messages from Solana.
      const encryptedMessages = await fetchEncryptedMessages(provider);

      // 2. Keep only messages involving the connected wallet.
      const myMessages = encryptedMessages.filter(
        (item) => item.sender === wallet || item.recipient === wallet
      );

      // 3. Decrypt each message locally.
      const decryptedMessages: ChatMessage[] = await Promise.all(
        myMessages.map(async (item) => {
          try {
            const nonce = await encodeEncryptionBytes(
              Uint8Array.from(item.nonce)
            );

            const plaintext = await decryptMessage(
              {
                version: 1,
                senderPublicKey: item.senderPublicKey,
                recipientPublicKey: item.recipientPublicKey,
                nonce,
                ciphertext: item.ciphertext,
              },
              encryptionKeys
            );

            return {
              address: item.address,
              sender: item.sender,
              recipient: item.recipient,
              messageId: item.messageId,
              content: plaintext,
              timestamp: item.timestamp,
            };
          } catch {
            return {
              address: item.address,
              sender: item.sender,
              recipient: item.recipient,
              messageId: item.messageId,
              content: "Unable to decrypt this message with the currently unlocked key.",
              timestamp: item.timestamp,
            };
          }
        })
      );

      setMessages(decryptedMessages);
    } catch (e) {
      setHistoryError(
        e instanceof Error
          ? e.message
          : "Could not load encrypted message history."
      );
    } finally {
      setHistoryBusy(false);
    }
  }, [wallet, encryptionKeys]);

  useEffect(() => {
    if (!wallet) {
      setMessages([]);
      return;
    }

    void loadMessages();

    // Listen for on-chain changes to this Solana program.
    const subscriptionId = connection.onProgramAccountChange(
      new PublicKey("AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH"),
      () => {
        void loadMessages();
      },
      "confirmed"
    );

    return () => {
      void connection.removeProgramAccountChangeListener(subscriptionId);
    };
  }, [wallet, loadMessages]);


  async function handleDeleteEncryptedMessage(address: string) {
    const phantom = window.phantom?.solana;

    if (!phantom || !wallet) {
      setHistoryError("Connect Phantom first.");
      return;
    }

    try {
      setDeletingAddress(address);
      setError("");
      setHistoryError("");
      setStatus("Waiting for encrypted message deletion approval...");

      const provider = createAnchorProvider(phantom as any);

      const result = await deleteEncryptedMessage(provider, address);

      console.log("Encrypted message deleted:", result.signature);

      setStatus("Encrypted message deleted. Rent refunded to your wallet.");
      setSignature(result.signature);

      await loadMessages();
    } catch (e) {
      console.error("Encrypted message deletion failed:", e);

      setHistoryError(
        e instanceof Error
          ? e.message
          : "Encrypted message deletion failed."
      );

      setStatus("Encrypted message deletion failed");
    } finally {
      setDeletingAddress(null);
    }
  }


  const shortAddress = wallet
    ? `${wallet.slice(0, 4)}...${wallet.slice(-4)}`
    : "";

  const byteLength = new TextEncoder().encode(message).length;
  const conversations = wallet
    ? getConversations(messages, wallet)
    : [];

  const selectedMessages = messages.filter(
    (item) =>
      selectedAddress &&
      (item.sender === selectedAddress ||
        item.recipient === selectedAddress),
  );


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
            href="https://explorer.solana.com/address/AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH?cluster=devnet"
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
            {/* Main dashboard */}
            <section className="min-w-0 space-y-6">

              {/* Welcome section */}
              <div className="relative overflow-hidden rounded-3xl border border-violet-400/20 bg-gradient-to-br from-[#14251F] via-[#111820] to-[#211735] p-7 sm:p-10">
                <div className="relative z-10">
                  <span className="inline-flex rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-xs text-violet-300">
                    ◆ BUILT ON SOLANA
                  </span>

                  <h1 className="mt-6 max-w-xl text-3xl font-bold tracking-tight sm:text-5xl">
                    Welcome to <span className="text-violet-300">PDA Chat.</span>
                  </h1>

                  <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400 sm:text-base">
                    Your decentralized messaging workspace.
                    Send encrypted messages, manage your keys,
                    and explore your activity on Solana Devnet.
                  </p>

                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link
                      href="/messages"
                      className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
                    >
                      Open Messages →
                    </Link>

                    <a
                      href="https://explorer.solana.com/address/AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH?cluster=devnet"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 hover:bg-white/5"
                    >
                      View Program ↗
                    </a>
                  </div>
                </div>
              </div>

              {/* Statistics */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <div className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5">
                  <p className="text-sm text-slate-400">Total messages</p>
                  <p className="mt-3 text-3xl font-bold">{messages.length}</p>
                  <p className="mt-2 text-xs text-slate-500">Messages involving your wallet</p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5">
                  <p className="text-sm text-slate-400">Conversations</p>
                  <p className="mt-3 text-3xl font-bold">{conversations.length}</p>
                  <p className="mt-2 text-xs text-slate-500">Unique conversation partners</p>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5">
                  <p className="text-sm text-slate-400">Encryption keys</p>
                  <p className="mt-3 text-xl font-bold">
                    {encryptionKeys ? "Unlocked" : "Locked"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {encryptionKeys
                      ? "Local encryption keys available"
                      : "Unlock your saved keys"}
                  </p>
                </div>
              </div>

              {/* Quick actions */}
              <div>
                <h2 className="mb-4 text-lg font-semibold">Quick actions</h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Link
                    href="/messages"
                    className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5 transition hover:border-violet-400/40"
                  >
                    <div className="text-2xl text-violet-300">◈</div>
                    <h3 className="mt-3 font-semibold">Private messages</h3>
                    <p className="mt-2 text-sm text-slate-400">
                      Open conversations and send encrypted messages.
                    </p>
                  </Link>

                  <Link
                    href="/messages"
                    className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5 transition hover:border-cyan-400/40"
                  >
                    <div className="text-2xl text-cyan-300">◇</div>
                    <h3 className="mt-3 font-semibold">Encryption management</h3>
                    <p className="mt-2 text-sm text-slate-400">
                      Manage your local encryption keys and registration.
                    </p>
                  </Link>
                </div>
              </div>

              {/* Recent message history */}
              <div>
                <h2 className="mb-4 text-lg font-semibold">Recent activity</h2>

                <MessageHistory
                  wallet={wallet}
                  messages={messages}
                  historyBusy={historyBusy}
                  historyError={historyError}
                  deletingAddress={deletingAddress}
                  onRefresh={() => void loadMessages()}
                  onDelete={handleDeleteEncryptedMessage}
                />
              </div>
            </section>

            {/* Dashboard right panel */}
            <aside className="space-y-5">

              {/* Wallet overview */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Wallet overview</h3>
                  <span className={`h-2 w-2 rounded-full ${wallet ? "bg-emerald-400" : "bg-slate-600"
                    }`} />
                </div>

                <p className="mt-4 text-xs text-slate-500">CONNECTED WALLET</p>
                <p className="mt-1 break-all text-sm font-medium">
                  {wallet || "No wallet connected"}
                </p>
                <div className="mt-4 rounded-xl border border-violet-400/10 bg-violet-400/[0.04] p-4">
                  <p className="text-xs text-slate-500">DEVNET BALANCE</p>

                  <p className="mt-2 text-2xl font-bold text-white">
                    {!wallet
                      ? "—"
                      : balanceLoading
                        ? "Loading..."
                        : solBalance !== null
                          ? `${solBalance.toFixed(4)} SOL`
                          : "Unavailable"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Solana Devnet
                  </p>
                </div>

                <div className="mt-4 border-t border-white/[0.07] pt-4">
                  <p className="text-xs text-slate-500">NETWORK</p>
                  <p className="mt-1 text-sm">Solana Devnet</p>
                  <p className="mt-2 text-xs text-slate-500">{status}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {installed
                      ? "Phantom extension detected"
                      : "Phantom extension not detected"}
                  </p>
                </div>
              </div>

              {/* Existing encryption functionality */}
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

              {/* Program details */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#0d111d] p-5">
                <h3 className="font-semibold">Program details</h3>

                <p className="mt-3 text-xs text-slate-500">PROGRAM ID</p>

                <p className="mt-1 break-all font-mono text-[11px] leading-5 text-slate-400">
                  AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH
                </p>

                <a
                  className="mt-3 inline-block text-xs text-violet-300 hover:text-violet-200"
                  href="https://explorer.solana.com/address/AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH?cluster=devnet"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Inspect on Explorer ↗
                </a>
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
