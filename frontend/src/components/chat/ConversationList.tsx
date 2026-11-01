
"use client";

import type { Conversation } from "@/lib/conversations";

type ConversationListProps = {
    conversations: Conversation[];
    selectedAddress: string | null;
    onSelect: (address: string) => void;
    onNewChat: () => void;
};

export default function ConversationList({
    conversations,
    selectedAddress,
    onSelect,
    onNewChat,
}: ConversationListProps) {
    return (
        <aside className="flex h-full w-full flex-col border-r border-[#2A3942] bg-[#111B21] md:w-[360px]">
            <header className="flex items-center justify-between p-5">
                <h2 className="text-xl font-bold text-white">Chats</h2>

                <button
                    onClick={onNewChat}
                    className="rounded-lg bg-[#075E46] px-3 py-2 text-sm font-medium text-white hover:bg-[#087A5A]"
                >
                    + New Chat
                </button>
            </header>

            <div className="px-4 pb-3">
                <input
                    placeholder="Search wallet address..."
                    className="w-full rounded-lg border border-[#35454D] bg-[#202C33] px-4 py-3 text-sm text-white outline-none focus:border-[#34D399]"
                />
            </div>

            <div className="flex-1 overflow-y-auto">
                {conversations.map((conversation) => {
                    const address = conversation.address;
                    const selected = selectedAddress === address;

                    return (
                        <button
                            key={address}
                            onClick={() => onSelect(address)}
                            className={`flex w-full items-center gap-3 p-4 text-left transition ${selected ? "bg-[#26343D]" : "hover:bg-[#202C33]"
                                }`}
                        >
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#075E46] font-bold text-white">
                                {address.slice(0, 2)}
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-semibold text-white">
                                    {address.slice(0, 8)}...{address.slice(-6)}
                                </div>

                                <p className="mt-1 truncate text-xs text-[#AEBAC1]">
                                    {conversation.lastMessage.content}
                                </p>
                            </div>
                        </button>
                    );
                })}

                {conversations.length === 0 && (
                    <p className="p-6 text-center text-sm text-[#AEBAC1]">
                        No conversations yet. Start a new chat.
                    </p>
                )}
            </div>
        </aside>
    );
}

