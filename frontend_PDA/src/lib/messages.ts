import { BN, type Idl, type Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import nacl from "tweetnacl";
import { encryptedMessagePda, encryptionKeyPda } from "./solana";
import { fromB64, toB64 } from "./keys";

// The program only says ciphertext must be "within the size limit". Adjust to match your constant.
export const MAX_PLAINTEXT_BYTES = 160;

export interface Msg {
  pda: string;
  address: PublicKey;
  sender: PublicKey;
  recipient: PublicKey;
  senderKey: Uint8Array;
  recipientKey: Uint8Array;
  nonce: Uint8Array;
  ciphertext: string;
  timestamp: number; // unix seconds
}

export const bytesEqual = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);

export function friendly(e: unknown): string {
  const a = e as any;
  const msg: string = a?.error?.errorMessage ?? a?.message ?? String(e);
  if (/reject|denied|declin/i.test(msg)) return "The request was rejected in Phantom.";
  if (/insufficient|0x1\b/i.test(msg)) return "Not enough Devnet SOL for this transaction.";
  return msg;
}

export async function fetchRegistryKey(program: Program<Idl>, owner: PublicKey) {
  const acc = await (program.account as any).encryptionKey.fetchNullable(encryptionKeyPda(owner));
  return acc ? Uint8Array.from(acc.encryptionPublicKey as number[]) : null;
}

export async function registerKey(program: Program<Idl>, owner: PublicKey, pub: Uint8Array, update: boolean) {
  const m = program.methods as any;
  const call = update ? m.updateEncryptionKey(Array.from(pub)) : m.registerEncryptionKey(Array.from(pub));
  return call.accounts({ encryptionKey: encryptionKeyPda(owner), owner }).rpc();
}

export async function fetchMessages(program: Program<Idl>, me: PublicKey): Promise<Msg[]> {
  const ns = (program.account as any).encryptedMessage;
  // Layout: 8-byte discriminator, then sender (32), then recipient (32).
  const [sent, received] = await Promise.all([
    ns.all([{ memcmp: { offset: 8, bytes: me.toBase58() } }]),
    ns.all([{ memcmp: { offset: 40, bytes: me.toBase58() } }]),
  ]);
  const byAddress = new Map<string, Msg>();
  for (const { publicKey, account: a } of [...sent, ...received]) {
    byAddress.set(publicKey.toBase58(), {
      pda: publicKey.toBase58(),
      address: publicKey,
      sender: a.sender,
      recipient: a.recipient,
      senderKey: Uint8Array.from(a.senderEncryptionKey),
      recipientKey: Uint8Array.from(a.recipientEncryptionKey),
      nonce: Uint8Array.from(a.nonce),
      ciphertext: a.ciphertext,
      timestamp: a.timestamp.toNumber(),
    });
  }
  return [...byAddress.values()].sort((x, y) => x.timestamp - y.timestamp);
}

export async function sendMessage(
  program: Program<Idl>,
  me: PublicKey,
  recipient: PublicKey,
  kp: nacl.BoxKeyPair,
  text: string,
) {
  const [mine, theirs] = await Promise.all([fetchRegistryKey(program, me), fetchRegistryKey(program, recipient)]);
  if (!mine || !bytesEqual(mine, kp.publicKey)) throw new Error("Register this device's encryption key before sending.");
  if (!theirs) throw new Error("This wallet hasn't registered an encryption key, so it can't receive messages yet.");

  const nonce = nacl.randomBytes(24);
  const box = nacl.box(new TextEncoder().encode(text), nonce, theirs, kp.secretKey);
  const messageId = new BN(Date.now());

  return (program.methods as any)
    .sendEncryptedMessage(messageId, Array.from(mine), Array.from(theirs), Array.from(nonce), toB64(box))
    .accounts({
      encryptedMessage: encryptedMessagePda(me, messageId),
      sender: me,
      recipient,
      senderKeyRegistry: encryptionKeyPda(me),
      recipientKeyRegistry: encryptionKeyPda(recipient),
    })
    .rpc();
}

export function deleteMessage(program: Program<Idl>, me: PublicKey, m: Msg) {
  return (program.methods as any).deleteEncryptedMessage().accounts({ encryptedMessage: m.address, sender: me }).rpc();
}

/** Returns the plaintext, or null if this device's key can't open the message. */
export function decryptMessage(m: Msg, me: PublicKey, kp: nacl.BoxKeyPair): string | null {
  const iAmSender = m.sender.equals(me);
  const myKey = iAmSender ? m.senderKey : m.recipientKey;
  const theirKey = iAmSender ? m.recipientKey : m.senderKey;
  if (!bytesEqual(myKey, kp.publicKey)) return null;
  try {
    const out = nacl.box.open(fromB64(m.ciphertext), m.nonce, theirKey, kp.secretKey);
    return out ? new TextDecoder().decode(out) : null;
  } catch {
    return null;
  }
}
