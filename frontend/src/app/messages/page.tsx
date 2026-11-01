

"use client";
import EncryptionPanel from "@/components/encryption/EncryptionPanel";
import MessageHistory from "@/components/chat/MessageHistory";
import MessageComposer from "@/components/chat/MessageComposer";
import AppHeader from "@/components/layout/AppHeader";
import HeroSection from "@/components/landing/HeroSection";
import { useCallback, useEffect, useState } from "react";
import { AnchorProvider, BN } from "@coral-xyz/anchor";
import { PublicKey, clusterApiUrl, Connection } from "@solana/web3.js";
import ConversationList from "@/components/chat/ConversationList";
import ChatWindow from "@/components/chat/ChatWindow";
import { getConversations } from "@/lib/conversations";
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
  const [selectedAddress, setSelectedAddress] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"messages" | "encryption">("messages");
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
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatAddress, setNewChatAddress] = useState("");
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

  async function handleSendMessage(recipientOverride?: string) {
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
    const recipientAddress = (recipientOverride ?? recipient).trim();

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
      selectedAddress !== null &&
      (item.sender === selectedAddress ||
        item.recipient === selectedAddress),
  );



  return (
    <main className="h-dvh w-full overflow-hidden bg-[#111416] text-white">
      <div className="flex h-full min-h-0 w-full max-w-none flex-col overflow-hidden border border-violet-400/80 bg-[#111416] p-2 shadow-2xl sm:p-3">
        <nav className="flex h-14 shrink-0 items-center justify-center gap-3 bg-[#111416] px-3 py-1">
          <button
            onClick={() => setActiveView("messages")}
            className={`rounded-lg border border-violet-400 px-6 py-2 text-sm transition ${activeView === "messages"
              ? "bg-violet-500/15 text-violet-300"
              : "text-violet-300 hover:bg-violet-500/10"
              }`}
          >
            Message
          </button>

          <button
            onClick={() => setActiveView("encryption")}
            className={`rounded-lg border border-violet-400 px-6 py-2 text-sm transition ${activeView === "encryption"
              ? "bg-violet-500/15 text-violet-300"
              : "text-violet-300 hover:bg-violet-500/10"
              }`}
          >
            Encryption Key
          </button>

          <a
            href="https://explorer.solana.com/?cluster=devnet"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-violet-400 px-6 py-2 text-sm text-violet-300 transition hover:bg-violet-500/10"
          >
            Solana Explorer
          </a>
        </nav>
        <AppHeader
          wallet={wallet}
          shortAddress={shortAddress}
          busy={busy}
          onConnect={() => void connectWallet()}
          onDisconnect={() => void disconnectWallet()}
        />
        {activeView === "encryption" ? (
          <section className="flex flex-1 items-start justify-center overflow-y-auto bg-[#111416] p-6">
            <div className="w-full max-w-2xl">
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
            </div>
          </section>
        ) : (
          // Chat screen will go here

          <div className="flex min-h-0 flex-1">
            {/* Conversations sidebar */}
            <div className={`
        ${selectedAddress ? "hidden md:flex" : "flex"}
        w-full shrink-0 md:w-[360px]
      `}>
              <ConversationList
                conversations={conversations}
                selectedAddress={selectedAddress}
                onSelect={setSelectedAddress}
                onNewChat={() => {
                  setNewChatAddress("");
                  setError("");
                  setShowNewChatModal(true);
                }}
              />
            </div>


            {/* Selected conversation */}
            <section className={`
        ${selectedAddress ? "flex" : "hidden md:flex"}
        min-w-0 flex-1 flex-col
      `}>
              {selectedAddress && (
                <button
                  type="button"
                  onClick={() => setSelectedAddress(null)}
                  className="border-b border-[#2A3942] bg-[#202C33] p-2 text-left text-xs text-slate-300 md:hidden"
                >
                  ← Back to chats
                </button>
              )}

              <ChatWindow
                wallet={wallet}
                recipient={selectedAddress}
                messages={selectedMessages}
                busy={busy}
                deletingAddress={deletingAddress}
                onDelete={handleDeleteEncryptedMessage}
              />

              {selectedAddress && (
                <MessageComposer
                  message={message}
                  setMessage={setMessage}
                  wallet={wallet}
                  busy={busy}
                  byteLength={byteLength}
                  error={error}
                  onSend={() => void handleSendMessage(selectedAddress)}
                />
              )}
            </section>
          </div>
        )}
        {showNewChatModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-violet-400/40 bg-[#111820] p-6 shadow-2xl">

              <h2 className="text-xl font-semibold text-white">
                Start a New Chat
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Enter the recipient's Solana wallet address.
              </p>

              <input
                value={newChatAddress}
                onChange={(e) => setNewChatAddress(e.target.value)}
                placeholder="Enter Solana wallet address..."
                className="mt-5 w-full rounded-xl border border-[#35454D] bg-[#202C33] px-4 py-3 text-sm text-white outline-none focus:border-violet-400"
              />

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setShowNewChatModal(false)}
                  className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  onClick={() => {
                    try {
                      const address = new PublicKey(
                        newChatAddress.trim()
                      ).toBase58();

                      if (address === wallet) {
                        setError("You cannot chat with yourself.");
                        return;
                      }

                      setRecipient(address);
                      setSelectedAddress(address);
                      setError("");
                      setShowNewChatModal(false);
                    } catch {
                      setError("Please enter a valid Solana wallet address.");
                    }
                  }}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"
                >
                  Start Chat
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );

}