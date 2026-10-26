type HeroSectionProps = {
  status: string;
  installed: boolean;
};

export default function HeroSection({
  status,
  installed,
}: HeroSectionProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#35443b] bg-[#151e19] p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-violet-600/15 blur-3xl" />

      <div className="relative">
        <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[0.07] px-3 py-1.5 text-xs text-violet-200">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-300" />
          BUILT ON SOLANA
        </div>

        <h2 className="mt-5 text-3xl font-bold tracking-tight sm:text-4xl">
          Conversations,
          <span className="block bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">
            on your terms.
          </span>
        </h2>

        <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
          Send on-chain messages, manage your encryption keys, and explore
          your message accounts on Solana Devnet.
        </p>

        <div className="mt-6 flex flex-wrap gap-3 text-xs">
          <span className="rounded-lg border border-white/10 bg-black/10 px-3 py-2 text-slate-300">
            ◇ PDA message storage
          </span>
          <span className="rounded-lg border border-white/10 bg-black/10 px-3 py-2 text-slate-300">
            ◈ Phantom wallet
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="rounded-lg border border-white/10 px-3 py-2">
            {status}
          </span>
          {!installed && (
            <span className="text-amber-300">
              Phantom extension not detected
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
