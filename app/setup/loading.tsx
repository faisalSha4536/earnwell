export default function SetupLoading() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#101311] px-4 py-10">
      <div className="ambient-glow pointer-events-none fixed inset-0 z-0" />
      <div className="glass-panel relative z-10 w-full max-w-[620px] rounded-3xl p-8">
        <div className="h-3 w-24 animate-pulse rounded-full bg-white/[0.08]" />
        <div className="mt-5 h-8 w-64 animate-pulse rounded-lg bg-white/[0.08]" />
        <div className="mt-3 h-4 w-full animate-pulse rounded-lg bg-white/[0.05]" />
        <div className="mt-8 h-2 w-full animate-pulse rounded-full bg-white/[0.06]" />
        <div className="mt-8 space-y-4">
          <div className="h-14 w-full animate-pulse rounded-xl bg-white/[0.05]" />
          <div className="h-12 w-36 animate-pulse rounded-xl bg-white/[0.08]" />
        </div>
      </div>
    </div>
  );
}
