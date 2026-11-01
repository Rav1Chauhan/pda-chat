
"use client";

import { KeyboardEvent } from "react";

type MessageComposerProps = {
  message: string;
  setMessage: (value: string) => void;
  wallet: string | null;
  busy: boolean;
  byteLength: number;
  error: string;
  onSend: () => void;
  // Backward compatibility with the old page.tsx
  recipient?: string;
  setRecipient?: (value: string) => void;
  shortAddress?: string;
  signature?: string;
};

export default function MessageComposer({
  message,
  setMessage,
  wallet,
  busy,
  byteLength,
  error,
  onSend,
}: MessageComposerProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      if (message.trim() && !busy && byteLength <= 280) {
        onSend();
      }
    }
  }

  return (
    <footer className="border-t border-[#2A3942] bg-[#202C33] p-3 sm:p-4">
      <div className="flex items-end gap-3">
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={280}
          placeholder={
            wallet
              ? "Type a message..."
              : "Connect Phantom to send messages"
          }
          disabled={!wallet || busy}
          className="max-h-32 min-h-12 flex-1 resize-y rounded-2xl border border-[#35454D] bg-[#2A3942] px-4 py-3 text-sm text-white outline-none placeholder:text-[#AEBAC1] focus:border-[#34D399] disabled:opacity-50"
        />

        <button
          type="button"
          onClick={onSend}
          disabled={
            !wallet ||
            busy ||
            !message.trim() ||
            byteLength > 280
          }
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#075E46] text-xl text-white transition hover:bg-[#087A5A] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Send message"
        >
          {busy ? "…" : "➤"}
        </button>
      </div>

      <div className="mt-2 flex justify-between px-2">
        <p className="text-[11px] text-slate-500">
          Enter to send · Shift + Enter for a new line
        </p>

        <span
          className={`text-[11px] ${byteLength > 280 ? "text-red-400" : "text-slate-500"
            }`}
        >
          {byteLength}/280 bytes
        </span>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {error}
        </p>
      )}
    </footer>
  );
}
