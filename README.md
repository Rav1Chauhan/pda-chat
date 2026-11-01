# PDA Chat 🔐

**Decentralized, encrypted messaging built on Solana.**

PDA Chat is a decentralized messaging application that allows users to connect their Phantom wallets, create encryption keys, and exchange encrypted messages through a Solana program.

Messages are encrypted on the client side before being submitted to Solana Devnet. The application uses Program Derived Addresses (PDAs) to manage on-chain message accounts.

> **Project status:** Active development  
> **Network:** Solana Devnet

---

## ✨ Features

### Implemented

- **Phantom Wallet Integration** — Connect and disconnect Solana wallets.
- **Client-Side Encryption** — Encrypt messages before submitting them on-chain.
- **Encryption Key Management** — Generate, unlock and locally store encryption keypairs.
- **Encryption Key Registration** — Register and update encryption public keys on Solana.
- **Encrypted Messaging** — Send encrypted messages to other registered wallets.
- **Local Decryption** — Decrypt received messages in the browser using the unlocked encryption keys.
- **On-Chain Message Storage** — Store encrypted message data using Solana PDAs.
- **Message Deletion** — Close message accounts and refund their rent according to the program's deletion logic.
- **Conversation Interface** — View conversations and message history.
- **Dashboard** — View wallet information, message statistics and Devnet SOL balance.
- **Transaction Integration** — Interact with Solana Devnet through Phantom.

### Planned Features

- Wallet-gated private communities.
- SPL Token-based membership verification.
- NFT-gated messaging.
- Group conversations.
- Contact management.
- Message search and pagination.
- Notifications.
- Encrypted file sharing.
- Developer SDK and messaging API.
- DAO workspace and administration.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    A[User] --> B[Next.js Frontend]
    B --> C[Phantom Wallet]
    B --> D[Encryption Module]
    D --> E[Encrypt Message]
    E --> F[Anchor Program]
    F --> G[Solana Devnet]
    G --> H[PDA Message Accounts]
    H --> I[Fetch Encrypted Messages]
    I --> J[Client-Side Decryption]
    J --> K[Chat Interface]
```

### Messaging Workflow

1. The user connects a Phantom wallet.
2. The user creates or unlocks an encryption keypair.
3. The encryption public key is registered on Solana.
4. The sender retrieves the recipient's registered encryption public key.
5. The sender encrypts the message locally.
6. The encrypted message is submitted through the Anchor program.
7. The encrypted data is stored in a PDA account.
8. The recipient fetches the encrypted message.
9. The recipient decrypts it locally using their encryption keys.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend framework |
| React | User interface |
| TypeScript | Application logic |
| Tailwind CSS | Styling |
| Rust | Solana program development |
| Anchor | Solana program framework |
| Solana Web3.js | Blockchain interaction |
| Phantom | Wallet integration |
| libsodium | Cryptographic operations |
| Bun | Frontend package management |

---

## 📁 Project Structure

```text
pda-chat/
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx
│   │   │   └── messages/
│   │   │
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   ├── encryption/
│   │   │   ├── layout/
│   │   │   └── landing/
│   │   │
│   │   └── lib/
│   │       ├── encryption.ts
│   │       ├── key-storage.ts
│   │       ├── key-auth.ts
│   │       ├── encryption-registry.ts
│   │       ├── phantom-wallet.ts
│   │       └── messages.ts
│   │
│   └── package.json
│
├── programs/
│   └── pda-chat/
│       ├── src/
│       │   ├── lib.rs
│       │   ├── instructions.rs
│       │   ├── encrypted_message.rs
│       │   ├── state.rs
│       │   └── error.rs
│       │
│       └── tests/
│
├── tests/
├── Anchor.toml
├── Cargo.toml
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Install the following tools:

- Node.js
- Bun
- Rust
- Solana CLI
- Anchor Framework
- Phantom Wallet browser extension

### 1. Clone the repository

```bash
git clone https://github.com/Rav1Chauhan/pda-chat.git

cd pda-chat
```

### 2. Install frontend dependencies

```bash
cd frontend

bun install
```

### 3. Start the development server

```bash
bun run dev
```

Open:

```text
http://localhost:3000
```

### 4. Build the frontend

```bash
bun run build
```

---

## ⛓️ Solana Program

**Network:** Devnet

**Program ID:**

```text
AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH
```

View the program on Solana Explorer:

[Inspect PDA Chat on Solana Explorer](https://explorer.solana.com/address/AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH?cluster=devnet)

The program manages encrypted message accounts and encryption public-key registration.

---

## 🔐 Security and Privacy

PDA Chat is designed around client-side encryption.

- Messages are encrypted before being submitted to Solana.
- Encryption private keys are intended to remain under user control.
- Public encryption keys are registered on-chain.
- Message decryption happens in the client application.

### Important Security Considerations

- Blockchain transaction history is permanent and publicly observable.
- Closing an on-chain message account does not guarantee historical transaction data or ciphertext is erased.
- Sender, recipient and transaction metadata may be publicly traceable.
- Users should securely back up their encryption private keys.
- Losing encryption keys may result in permanently losing access to encrypted messages.
- The application has not been independently security audited.

**PDA Chat is an experimental Devnet project and should not be used to store sensitive production communications or real financial secrets.**

---

## 🧪 Testing

The project includes Solana program tests and frontend testing infrastructure.

For Anchor tests, from the repository root:

```bash
anchor test
```

For frontend tests:

```bash
cd frontend

bun run test
```

---

## 🗺️ Roadmap

- [x] Phantom wallet integration
- [x] Encryption key generation
- [x] Encryption key registration
- [x] Encrypted message submission
- [x] Client-side message decryption
- [x] Message history
- [x] Message deletion
- [x] Dashboard and wallet balance
- [ ] Contact management
- [ ] Token-gated private messaging
- [ ] NFT-gated communities
- [ ] Group messaging
- [ ] Notifications
- [ ] Encrypted file sharing
- [ ] Developer SDK
- [ ] Production security audit
- [ ] Mainnet deployment

---

## 🎯 Vision

The long-term vision of PDA Chat is to build wallet-native communication infrastructure for the Solana ecosystem.

The project aims to explore how wallet authentication, on-chain membership verification and client-side encryption can enable private communication for DAOs, Web3 communities and decentralized applications.

---

## 👨‍💻 Author

**Ravi Chauhan**

- GitHub: [@Rav1Chauhan](https://github.com/Rav1Chauhan)
- Project: [PDA Chat](https://github.com/Rav1Chauhan/pda-chat)

---

## 📄 License

Add a LICENSE file to the repository before specifying the project's license.

---

**Built with Rust, Anchor, Next.js and Solana.**
