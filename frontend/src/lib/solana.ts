import { AnchorProvider, BN, Program, type Idl } from "@coral-xyz/anchor";
import { Connection, PublicKey } from "@solana/web3.js";
import { Buffer } from "buffer";
import idlJson from "./idl/pda_chat.json";

// Anchor and web3.js expect a global Buffer in the browser.
if (typeof window !== "undefined") (window as any).Buffer ??= Buffer;

export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://api.devnet.solana.com";
export const connection = new Connection(RPC_URL, "confirmed");

export const idl = idlJson as unknown as Idl;
export const PROGRAM_ID = new PublicKey(idl.address);

const te = new TextEncoder();

export const encryptionKeyPda = (owner: PublicKey) =>
  PublicKey.findProgramAddressSync([te.encode("encryption_key"), owner.toBuffer()], PROGRAM_ID)[0];

export const encryptedMessagePda = (sender: PublicKey, messageId: BN) =>
  PublicKey.findProgramAddressSync(
    [te.encode("encrypted_message"), sender.toBuffer(), messageId.toArrayLike(Buffer, "le", 8)],
    PROGRAM_ID,
  )[0];

export function getProgram(wallet: ConstructorParameters<typeof AnchorProvider>[1]): Program<Idl> {
  const provider = new AnchorProvider(connection, wallet, { commitment: "confirmed" });
  return new Program(idl, provider);
}
