
"use client";

type AppHeaderProps = {
  wallet: string | null;
  shortAddress: string;
  busy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
};

export default function AppHeader({
  wallet,
  shortAddress,
  busy,
  onConnect,
  onDisconnect,
}: AppHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#080b14] px-4">
      <div className="flex items-center gap-2 lg:hidden">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 font-bold">
          P
        </div>
        <span className="text-sm font-bold">PDA Chat</span>
      </div>

      <div className="hidden sm:block">
        <p className="text-[10px] leading-tight text-slate-500">
          WORKSPACE / MESSAGES
        </p>
        <h2 className="mt-0.5 text-sm font-semibold leading-tight">
          Your private space
        </h2>
      </div>

      {wallet ? (
        <button
          type="button"
          onClick={onDisconnect}
          disabled={busy}
          className="ml-auto flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2 text-xs transition hover:bg-emerald-400/10 disabled:opacity-50"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>{shortAddress}</span>
          <span className="text-slate-500">⌄</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onConnect}
          disabled={busy}
          className="ml-auto rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-2 text-xs font-semibold transition hover:brightness-110 disabled:opacity-50"
        >
          {busy ? "Connecting..." : "Connect Phantom ↗"}
        </button>
      )}
    </header>
  );
}
