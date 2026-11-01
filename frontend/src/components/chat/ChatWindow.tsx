
"use client";

import type { ChatMessage } from "@/lib/messages";

type ChatWindowProps = {
    wallet: string | null;
    recipient: string | null;
    messages: ChatMessage[];
    busy: boolean;
    deletingAddress: string | null;
    onDelete: (address: string) => void;
};

export default function ChatWindow({
    wallet,
    recipient,
    messages,
    busy,
    deletingAddress,
    onDelete,
}: ChatWindowProps) {
    if (!recipient) {
        return (
            <main className="flex flex-1 items-center justify-center bg-[#0B141A]">
                <div className="text-center">
                    <div className="text-5xl">🔐</div>
                    <h2 className="mt-5 text-xl font-semibold text-white">
                        Welcome to PDA Chat
                    </h2>
                    <p className="mt-2 text-sm text-slate-400">
                        Select a conversation or start a new chat.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#0B141A]">
            {/* Chat header */}
            <header className="flex shrink-0 items-center gap-3 border-b border-[#2A3942] bg-[#202C33] p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#075E46] font-bold text-white">
                    {recipient.slice(0, 2)}
                </div>

                <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-white">
                        {recipient.slice(0, 8)}...{recipient.slice(-6)}
                    </h2>
                    <p className="text-xs text-[#34D399]">
                        Encrypted conversation
                    </p>
                </div>
            </header>

            {/* Messages */}
            <section className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {messages.length === 0 && (
                    <div className="flex h-full items-center justify-center">
                        <p className="text-sm text-slate-400">
                            No messages yet. Say hello!
                        </p>
                    </div>
                )}

                {messages.map((item) => {
                    const isMine = item.sender === wallet;
                    const isDeleting = deletingAddress === item.address;

                    const date =
                        item.timestamp !== null
                            ? new Date(item.timestamp * 1000)
                            : null;

                    const validDate =
                        date !== null && Number.isFinite(date.getTime());

                    const failedDecryption = item.content.startsWith(
                        "Unable to decrypt this message"
                    );

                    return (
                        <div
                            key={item.address}
                            className={`flex ${isMine ? "justify-end" : "justify-start"
                                }`}
                        >
                            <article
                                className={`max-w-[85%] rounded-2xl p-3 sm:max-w-[70%] ${isMine
                                        ? "rounded-br-md bg-[#075E46]"
                                        : "rounded-bl-md bg-[#202C33]"
                                    }`}
                            >
                                <p
                                    className={`whitespace-pre-wrap break-words text-sm leading-6 ${failedDecryption ? "text-red-200" : "text-white"
                                        }`}
                                >
                                    {item.content}
                                </p>

                                <div className="mt-2 flex flex-wrap items-center justify-end gap-3 text-[10px] text-slate-400">
                                    <span>
                                        {validDate
                                            ? date.toLocaleTimeString([], {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })
                                            : `#${item.messageId}`}
                                    </span>

                                    <a
                                        href={`https://explorer.solana.com/address/${item.address}?cluster=devnet`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="underline hover:text-white"
                                    >
                                        PDA ↗
                                    </a>

                                    {isMine && (
                                        <button
                                            type="button"
                                            disabled={isDeleting || busy}
                                            onClick={() => {
                                                const confirmed = window.confirm(
                                                    "Permanently delete this encrypted message from Solana Devnet? Its rent will be refunded."
                                                );

                                                if (confirmed) {
                                                    onDelete(item.address);
                                                }
                                            }}
                                            className="text-red-300 hover:text-red-200 disabled:opacity-40"
                                        >
                                            {isDeleting ? "Deleting..." : "Delete"}
                                        </button>
                                    )}
                                </div>
                            </article>
                        </div>
                    );
                })}
            </section>
        </div>
    );
}
