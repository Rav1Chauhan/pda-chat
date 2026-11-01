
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
          <h3 className="font-semibold">Private message history</h3>
          <p className="mt-1 text-xs text-slate-500">
            Encrypted messages decrypted locally in your browser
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
          Connect Phantom to load your private message history.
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
          <p className="mt-4 text-sm font-medium">No private messages yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Your encrypted messages will appear here after sending or receiving one.
          </p>
        </div>
      )}

      <div className="max-h-[560px] space-y-4 overflow-y-auto p-4 sm:p-6">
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
              className={`flex w-full ${isMine ? "justify-end" : "justify-start"
                }`}
            >
              <article
                className={`max-w-[92%] rounded-2xl p-4 sm:max-w-[80%] ${isMine
                    ? "rounded-br-md border border-[#075E46] bg-[#075E46]"
                    : "rounded-bl-md border border-[#2A3942] bg-[#202C33]"
                  }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p
                    className={`text-xs font-semibold ${isMine ? "text-[#B8DCCF]" : "text-[#34D399]"
                      }`}
                  >
                    {isMine
                      ? "You"
                      : `${item.sender.slice(0, 6)}...${item.sender.slice(-6)}`}
                  </p>

                  <span className="text-[10px] text-slate-400">
                    {validDate
                      ? date.toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                      : `Message #${item.messageId}`}
                  </span>
                </div>

                <p
                  className={`mt-3 whitespace-pre-wrap break-words text-sm leading-6 ${failedDecryption ? "text-red-200" : "text-slate-100"
                    }`}
                >
                  {item.content}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px]">
                  <a
                    href={`https://explorer.solana.com/address/${item.address}?cluster=devnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-400 underline underline-offset-2 hover:text-white"
                  >
                    View PDA ↗
                  </a>

                  <span className="text-slate-400">
                    🔒 Encrypted
                  </span>

                  {isMine && (
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => {
                        const confirmed = window.confirm(
                          "Delete this encrypted message permanently from Solana Devnet? The account will be closed and its rent refunded to you."
                        );

                        if (confirmed) {
                          onDelete(item.address);
                        }
                      }}
                      className="ml-auto text-red-300 transition hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting..." : "Delete"}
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
