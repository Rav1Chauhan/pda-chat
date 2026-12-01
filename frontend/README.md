# PDA Chat frontend

Next.js (App Router) + Tailwind + Anchor client for the `pda_chat` program on Solana Devnet.

## Setup

```bash
# from the repo root: replace the existing frontend/ with this one, then
cp target/idl/pda_chat.json frontend/src/lib/idl/pda_chat.json   # run `anchor build` first
cd frontend
bun install        # or npm install
bun run dev        # http://localhost:3000
```

Optional: copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_RPC_URL` to a private Devnet RPC.

## How it maps to the program

| UI action | Instruction |
|---|---|
| Register key (first time) | `register_encryption_key` |
| Update registered key | `update_encryption_key` |
| Send | `send_encrypted_message` |
| Delete | `delete_encrypted_message` |

Inbox and sent items are read with `getProgramAccounts` filtered on `sender` (offset 8) or `recipient` (offset 40).

## Crypto

- X25519 + XSalsa20-Poly1305 via `tweetnacl` (`nacl.box`), the same primitive as libsodium's `crypto_box`. 24-byte nonce, 32-byte keys, matching the IDL.
- `ciphertext` is stored as base64.
- The secret key is kept in `localStorage`, wrapped with AES-GCM using a PBKDF2 (600k iterations) passphrase key.
- `MAX_PLAINTEXT_BYTES` in `src/lib/messages.ts` is a guess (160). Set it from your program's ciphertext limit.
- `send_message` / `delete_message` (plaintext) are intentionally not used.
