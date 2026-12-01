# PDA Chat 🔐

**Decentralized, encrypted messaging powered by Solana.**

PDA Chat is a decentralized messaging application that enables users to exchange encrypted messages using Solana wallets, client-side cryptography, and Program Derived Addresses (PDAs).

[![Live Demo](https://img.shields.io/badge/Live-Demo-14F195?style=for-the-badge)](https://pda-chat-six.vercel.app/)
[![Solana](https://img.shields.io/badge/Solana-Devnet-9945FF?style=for-the-badge)](https://solana.com/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-black?style=for-the-badge)](https://github.com/Rav1Chauhan/pda-chat)

## 🌐 Live Demo

**Application:** https://pda-chat-six.vercel.app/

**Network:** Solana Devnet

## ✨ Features

- Phantom wallet integration
- Wallet-based authentication
- Client-side message encryption and decryption
- X25519 encryption key generation
- Passphrase-protected local key storage
- On-chain encryption public key registration
- PDA-based encrypted message storage
- Message history and conversation interface
- Authorized message account deletion
- Devnet SOL balance dashboard
- Responsive user interface

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Rust | Smart contract development |
| Anchor | Solana program framework |
| Solana | Blockchain infrastructure |
| Next.js 14 | Frontend framework |
| React | User interface |
| TypeScript | Application logic |
| Tailwind CSS | Styling |
| Solana Web3.js | Blockchain interaction |
| TweetNaCl | Message encryption |
| Web Crypto API | Local key protection |
| Phantom | Wallet integration |
| Vercel | Frontend deployment |

## 🏗️ Architecture

```mermaid
flowchart TD
    A[User] --> B[Next.js Frontend]
    B --> C[Phantom Wallet]
    B --> D[Client-Side Encryption]
    D --> E[Encrypted Message]
    E --> F[Anchor Program]
    F --> G[Solana Devnet]
    G --> H[PDA Message Accounts]
    H --> I[Fetch Messages]
    I --> J[Client-Side Decryption]
    J --> K[Chat Interface]
```

## ⚙️ How It Works

1. Connect your Phantom wallet.
2. Generate an encryption keypair.
3. Protect your encryption private key with a passphrase.
4. Register your encryption public key on Solana.
5. Enter the recipient's wallet address.
6. Retrieve the recipient's registered encryption public key.
7. Encrypt the message locally.
8. Sign and submit the transaction through Phantom.
9. Store the encrypted message in a Solana PDA.
10. Retrieve and decrypt messages using the appropriate encryption keys.

## 📁 Project Structure

```text
pda-chat/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   │       ├── idl/
│   │       ├── keys.ts
│   │       ├── messages.ts
│   │       ├── phantom.ts
│   │       └── solana.ts
│   ├── .env.example
│   ├── next.config.mjs
│   └── package.json
├── indexer/
├── programs/
│   └── pda-chat/
├── Anchor.toml
├── Cargo.toml
└── README.md
```

## ⛓️ Solana Program

**Network:** Devnet

**Program ID:**

```text
AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH
```

[View Program on Solana Explorer](https://explorer.solana.com/address/AtALEJAPCCS6wq2CurbVeMrfhBktYBbWvE2SyVydYGeH?cluster=devnet)

### Program Capabilities

- Register encryption public keys.
- Update registered encryption keys.
- Create encrypted message accounts.
- Store ciphertext using PDAs.
- Authorize message account deletion.
- Refund account rent upon authorized closure.

## 🔐 Security and Privacy

PDA Chat encrypts messages before submitting them to the blockchain.

- X25519-based shared-key cryptography through TweetNaCl.
- Authenticated message encryption using NaCl Box.
- AES-GCM protection for locally stored encryption private keys.
- PBKDF2-SHA256 passphrase-based key derivation.
- Wallet signatures for on-chain transactions.
- PDA-based account management.

Plaintext messages are not intentionally submitted to Solana.

However, wallet addresses, transaction metadata and historical ciphertext may remain publicly observable. Deleting a message account does not erase historical blockchain transactions.

**This project is experimental, runs on Devnet, and has not been independently security audited.**

## 🚀 Getting Started

### Prerequisites

- Node.js
- Bun
- Rust
- Solana CLI
- Anchor CLI
- Phantom Wallet

### Clone the Repository

```bash
git clone https://github.com/Rav1Chauhan/pda-chat.git
cd pda-chat
```

### Install Dependencies

```bash
cd frontend
bun install
```

### Configure Environment Variables

Create a `.env.local` file inside the frontend directory:

```env
NEXT_PUBLIC_RPC_URL=https://api.devnet.solana.com
```

### Run Locally

```bash
bun run dev
```

Open http://localhost:3000.

### Build for Production

```bash
bun run build
```

### Build the Solana Program

From the repository root:

```bash
anchor build
```

## ▲ Vercel Deployment

The frontend is hosted on Vercel.

| Configuration | Value |
|---|---|
| Framework | Next.js |
| Root Directory | frontend |
| Production Branch | main |
| Blockchain Network | Solana Devnet |

**Live URL:** https://pda-chat-six.vercel.app/

## 🗺️ Roadmap

- [x] Phantom wallet integration
- [x] Encryption key generation
- [x] On-chain key registration
- [x] Encrypted messaging
- [x] Client-side decryption
- [x] Message deletion
- [x] Conversation dashboard
- [x] Vercel frontend deployment
- [ ] Contact management
- [ ] Token-gated messaging
- [ ] NFT-gated communities
- [ ] Group messaging
- [ ] Real-time notifications
- [ ] Message indexing and pagination
- [ ] Encrypted file sharing
- [ ] Developer SDK
- [ ] Security audit
- [ ] Mainnet deployment

## 🎯 Vision

PDA Chat aims to explore decentralized communication infrastructure for the Solana ecosystem, enabling wallet-native messaging for DAOs, Web3 communities and decentralized applications.

## 🤝 Contributing

Contributions, feature suggestions and bug reports are welcome. Feel free to open an issue or submit a pull request.

## 👨‍💻 Developer

**Ravi Chauhan — Blockchain & Web3 Developer**

- [GitHub](https://github.com/Rav1Chauhan)
- [LinkedIn](https://www.linkedin.com/in/rav1chauhan/)
- [Portfolio](https://ravi-chauhan-portfolio.vercel.app/)

---

**Built with Rust, Anchor, Next.js and Solana.**

⭐ Star this repository if you find the project useful.
