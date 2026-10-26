"use client";

type MessageComposerProps = {
  message: string;
  setMessage: (value: string) => void;
  wallet: string | null;
  shortAddress: string;
  busy: boolean;
  byteLength: number;
  error: string;
  signature: string;
  onSend: () => void;
};

export default function MessageComposer({
  message,
  setMessage,
  wallet,
  shortAddress,
  busy,
  byteLength,
  error,
  signature,
  onSend,
}: MessageComposerProps) {
  return (
    <div className="mt-6 rounded-2xl border border-[#2A3942] bg-[#202C33] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Compose a message</h3>
          <p className="mt-1 text-xs text-slate-500">
            Network: Solana Devnet
          </p>
        </div>
        <span className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-400">
          280 bytes max
        </span>
      </div>

      <label htmlFor="message" className="sr-only">
        Message content
      </label>
      <textarea
        id="message"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        maxLength={280}
        rows={4}
        placeholder="Write something worth sharing..."
        disabled={!wallet || busy}
        className="mt-5 w-full resize-y rounded-xl border border-[#35454D] bg-[#2A3942] p-4 text-sm leading-6 text-[#E9EDEF] outline-none transition placeholder:text-[#AEBAC1] focus:border-[#34D399] disabled:opacity-50"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {wallet
            ? `Sending from ${shortAddress}`
            : "Connect Phantom to send"}
        </p>

        <div className="flex items-center gap-4">
          <span
            className={`text-xs ${
              byteLength > 280 ? "text-red-400" : "text-slate-500"
            }`}
          >
            {byteLength}/280 bytes
          </span>

          <button
            type="button"
            onClick={onSend}
            disabled={!wallet || busy || !message.trim() || byteLength > 280}
            className="rounded-xl bg-[#075E46] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#087A5A] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Please wait..." : "Send on-chain ↗"}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 break-words rounded-xl border border-red-400/20 bg-red-400/[0.05] p-3 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {signature && (
        <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-4">
          <p className="text-sm font-medium text-emerald-300">
            Transaction submitted
          </p>
          <a
            className="mt-2 block break-all text-xs text-violet-300 underline"
            href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View transaction on Explorer ↗
          </a>
        </div>
      )}
    </div>
  );
}
