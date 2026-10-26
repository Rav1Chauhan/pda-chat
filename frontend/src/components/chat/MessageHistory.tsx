"use client";

import type { ChatMessage } from "@/lib/messages";

type MessageHistoryProps = {
  wallet: string | null;
  messages: ChatMessage[];
  historyBusy: boolean;
  historyError: string;
  deletingAddress: string | null;
  onRefresh: () => void;
  onDelete: (address: string) => void;
};

export default function MessageHistory({
  wallet,
  messages,
  historyBusy,
  historyError,
  deletingAddress,
  onRefresh,
  onDelete,
}: MessageHistoryProps) {
  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-[#2A3942] bg-[#111B21]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] p-5 sm:p-6">
        <div>
          <h3 className="font-semibold">Message history</h3>
          <p className="mt-1 text-xs text-slate-500">
            Messages read from on-chain PDA accounts
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={!wallet || historyBusy}
          className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-40"
        >
          {historyBusy ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      {!wallet && (
        <p className="m-5 rounded-xl bg-white/[0.03] p-4 text-sm text-slate-400">
          Connect Phantom to load your message history.
        </p>
      )}

      {historyError && (
        <p
          role="alert"
          className="m-5 rounded-xl border border-red-400/20 p-4 text-sm text-red-300"
        >
          {historyError}
        </p>
      )}

      {wallet && !historyBusy && !historyError && messages.length === 0 && (
        <div className="p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-xl text-slate-400">
            ◇
          </div>
          <p className="mt-4 text-sm font-medium">No messages yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Your messages will appear here after you send one.
          </p>
        </div>
      )}

      <div className="max-h-[560px] space-y-4 overflow-y-auto p-4 sm:p-6">
        {messages.map((item) => {
          const isMine = item.sender === wallet;
          const timestamp = item.timestamp;
          const date =
            timestamp !== null ? new Date(timestamp * 1000) : null;
          const validDate =
            date !== null && Number.isFinite(date.getTime());

          return (
            <div
              key={item.address}
              className={`flex w-full ${
                isMine ? "justify-end" : "justify-start"
              }`}
            >
              <article
                className={`max-w-[92%] rounded-2xl p-4 sm:max-w-[80%] ${
                  isMine
                    ? "rounded-br-md border border-[#075E46] bg-[#075E46]"
                    : "rounded-bl-md border border-[#2A3942] bg-[#202C33]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p
                    className={`text-xs font-semibold ${
                      isMine ? "text-[#B8DCCF]" : "text-[#34D399]"
                    }`}
                  >
                    {isMine
                      ? "You"
                      : `${item.sender.slice(0, 6)}...${item.sender.slice(-6)}`}
                  </p>

                  <span className="text-[10px] text-slate-500">
                    {validDate && date
                      ? date.toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : `Message #${item.messageId}`}
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-100">
                  {item.content}
                </p>

                <div className="mt-3 flex items-center gap-4 text-[11px]">
                  <a
                    href={`https://explorer.solana.com/address/${item.address}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 underline underline-offset-2 hover:text-white"
                  >
                    View PDA ↗
                  </a>

                  {isMine && (
                    <button
                      type="button"
                      onClick={() => onDelete(item.address)}
                      disabled={deletingAddress !== null}
                      className="text-red-300 underline underline-offset-2 hover:text-red-200 disabled:opacity-40"
                    >
                      {deletingAddress === item.address
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  )}
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </div>
  );
}
