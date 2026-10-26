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
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] bg-[#080b14]/90 px-5 py-4 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3 lg:hidden">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 font-bold">
          P
        </div>
        <span className="font-bold">PDA Chat</span>
      </div>

      <div className="hidden sm:block">
        <p className="text-xs text-slate-500">WORKSPACE / MESSAGES</p>
        <h2 className="mt-1 text-lg font-semibold">Your private space</h2>
      </div>

      {wallet ? (
        <button
          type="button"
          onClick={onDisconnect}
          disabled={busy}
          className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2.5 text-sm transition hover:bg-emerald-400/10 disabled:opacity-50"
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
          className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold shadow-lg shadow-violet-900/20 transition hover:brightness-110 disabled:opacity-50"
        >
          {busy ? "Connecting..." : "Connect Phantom ↗"}
        </button>
      )}
    </header>
  );
}
